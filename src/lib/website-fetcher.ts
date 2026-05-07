/**
 * Fetch up to N pages from a company website, run each through Mozilla
 * Readability for clean text extraction, and return an array of
 * `{ url, source_type, title, text }`.
 *
 * Skips:
 *  - non-2xx responses
 *  - off-domain redirects (we only want first-party content)
 *  - empty/JS-only pages (Readability returns null or <50 chars)
 *  - pages exceeding WEBSITE_FETCH_MAX_BYTES
 */
import { JSDOM, VirtualConsole } from "jsdom";
import { Readability } from "@mozilla/readability";

import {
  WEBSITE_FETCH_PATHS,
  WEBSITE_FETCH_TIMEOUT_MS,
  WEBSITE_FETCH_MAX_BYTES,
  WEBSITE_USER_AGENT,
} from "@/lib/constants";
import { withRequestId } from "@/lib/logger";
import { normalizeDomain } from "@/lib/normalize";

export type FetchedPage = {
  url: string;
  source_type: "homepage" | "about" | "team" | "services" | "blog" | "other";
  title: string | null;
  text: string;
};

const PATH_TO_TYPE: Record<string, FetchedPage["source_type"]> = {
  "/": "homepage",
  "/about": "about",
  "/team": "team",
  "/services": "services",
  "/blog": "blog",
};

async function fetchWithTimeout(url: string, ms: number): Promise<Response | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "User-Agent": WEBSITE_USER_AGENT,
        Accept: "text/html,application/xhtml+xml",
      },
    });
    return res;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function extractTextFromHtml(html: string, url: string): { title: string | null; text: string } {
  const virtualConsole = new VirtualConsole();
  // jsdom is noisy about CSS errors on real-world pages; we don't care.
  virtualConsole.on("error", () => {});
  virtualConsole.on("warn", () => {});

  const dom = new JSDOM(html, { url, virtualConsole });
  const reader = new Readability(dom.window.document);
  const parsed = reader.parse();
  if (!parsed) return { title: null, text: "" };

  const title = parsed.title ?? null;
  // textContent collapses tags; ensure we don't carry double-whitespace.
  const text = (parsed.textContent ?? "").replace(/\s+/g, " ").trim();
  return { title, text };
}

export async function fetchCompanyWebsite(
  rawDomain: string,
  requestId: string,
): Promise<FetchedPage[]> {
  const log = withRequestId(requestId);
  const domain = normalizeDomain(rawDomain);
  if (!domain) {
    log.warn({ rawDomain }, "website-fetcher: invalid domain");
    return [];
  }

  const pages: FetchedPage[] = [];

  for (const path of WEBSITE_FETCH_PATHS) {
    const url = `https://${domain}${path === "/" ? "" : path}`;
    const res = await fetchWithTimeout(url, WEBSITE_FETCH_TIMEOUT_MS);
    if (!res || !res.ok) {
      log.debug({ url, status: res?.status }, "website-fetcher: skip non-2xx");
      continue;
    }

    const finalUrl = new URL(res.url);
    if (normalizeDomain(finalUrl.hostname) !== domain) {
      log.debug({ url, finalUrl: res.url }, "website-fetcher: off-domain redirect");
      continue;
    }

    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("html")) continue;

    const lengthHeader = Number(res.headers.get("content-length") ?? "0");
    if (lengthHeader > WEBSITE_FETCH_MAX_BYTES) {
      log.debug({ url, lengthHeader }, "website-fetcher: too large");
      continue;
    }

    let html: string;
    try {
      html = await res.text();
    } catch {
      continue;
    }

    if (html.length > WEBSITE_FETCH_MAX_BYTES) continue;

    const { title, text } = extractTextFromHtml(html, url);
    if (text.length < 50) {
      log.debug({ url, len: text.length }, "website-fetcher: too short / JS-only");
      continue;
    }

    const sourceType = PATH_TO_TYPE[path] ?? "other";
    pages.push({ url, source_type: sourceType, title, text });
  }

  log.info({ domain, pagesFetched: pages.length }, "website-fetcher: done");
  return pages;
}
