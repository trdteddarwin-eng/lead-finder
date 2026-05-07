/**
 * Apify Google Maps scraper integration.
 *
 * We use the `compass~crawler-google-places` actor and poll synchronously
 * with a tight timeout. Returns a Result so callers can branch on partial
 * failures cleanly.
 */
import { getServerEnv } from "@/lib/env";
import {
  APIFY_POLL_INTERVAL_MS,
  APIFY_TIMEOUT_MS,
  SEARCH_MAX_PLACES_PER_SCRAPE,
} from "@/lib/constants";
import { withRequestId } from "@/lib/logger";
import { type Result, ok, err } from "@/lib/result";

export type ApifyPlace = {
  placeId: string;
  title: string;
  address?: string;
  city?: string;
  state?: string;
  countryCode?: string;
  phone?: string;
  website?: string;
  totalScore?: number;
  reviewsCount?: number;
  categoryName?: string;
  categories?: string[];
  location?: { lat?: number; lng?: number };
};

export type ApifyError =
  | { kind: "start_failed"; message: string }
  | { kind: "run_failed"; message: string }
  | { kind: "timeout"; message: string }
  | { kind: "fetch_results_failed"; message: string };

const ACTOR_RUNS_URL = "https://api.apify.com/v2/acts/compass~crawler-google-places/runs";
const RUN_STATUS_URL = (id: string) => `https://api.apify.com/v2/actor-runs/${id}`;
const RUN_DATASET_URL = (id: string) => `https://api.apify.com/v2/actor-runs/${id}/dataset/items`;

interface ApifyRunResponse {
  data?: { id?: string; status?: string };
}

export async function scrapeGoogleMaps(
  searchQuery: string,
  requestId: string,
): Promise<Result<ApifyPlace[], ApifyError>> {
  const log = withRequestId(requestId);
  const token = getServerEnv().APIFY_API_TOKEN;

  // 1. Start the run.
  let runRes: Response;
  try {
    runRes = await fetch(ACTOR_RUNS_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        searchStringsArray: [searchQuery],
        maxCrawledPlacesPerSearch: SEARCH_MAX_PLACES_PER_SCRAPE,
        language: "en",
        includeWebResults: false,
      }),
    });
  } catch (e) {
    return err({
      kind: "start_failed",
      message: e instanceof Error ? e.message : "network error",
    });
  }

  if (!runRes.ok) {
    const text = await runRes.text().catch(() => "");
    return err({ kind: "start_failed", message: text || `status ${runRes.status}` });
  }

  const runData = (await runRes.json().catch(() => null)) as ApifyRunResponse | null;
  const runId = runData?.data?.id;
  if (!runId) return err({ kind: "start_failed", message: "no run id returned" });

  log.info({ runId, searchQuery }, "apify: run started");

  // 2. Poll for completion.
  const startTime = Date.now();
  let runStatus = "";
  while (Date.now() - startTime < APIFY_TIMEOUT_MS) {
    await new Promise((r) => setTimeout(r, APIFY_POLL_INTERVAL_MS));
    let statusRes: Response;
    try {
      statusRes = await fetch(RUN_STATUS_URL(runId), {
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      continue;
    }
    if (!statusRes.ok) continue;
    const statusBody = (await statusRes.json().catch(() => null)) as ApifyRunResponse | null;
    runStatus = statusBody?.data?.status ?? "";
    if (runStatus === "SUCCEEDED") break;
    if (runStatus === "FAILED" || runStatus === "ABORTED") {
      return err({ kind: "run_failed", message: `apify run ${runStatus}` });
    }
  }

  if (runStatus !== "SUCCEEDED") {
    return err({ kind: "timeout", message: "apify run did not finish in time" });
  }

  // 3. Fetch dataset items.
  let datasetRes: Response;
  try {
    datasetRes = await fetch(RUN_DATASET_URL(runId), {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch (e) {
    return err({
      kind: "fetch_results_failed",
      message: e instanceof Error ? e.message : "network error",
    });
  }
  if (!datasetRes.ok) {
    return err({ kind: "fetch_results_failed", message: `status ${datasetRes.status}` });
  }

  const items = (await datasetRes.json().catch(() => [])) as unknown[];
  const places: ApifyPlace[] = [];
  for (const raw of items) {
    if (typeof raw !== "object" || raw === null) continue;
    const r = raw as Record<string, unknown>;
    const placeId = typeof r["placeId"] === "string" ? (r["placeId"] as string) : null;
    const title = typeof r["title"] === "string" ? (r["title"] as string) : null;
    if (!placeId || !title) continue;
    const place: ApifyPlace = {
      placeId,
      title,
    };
    if (typeof r["address"] === "string") place.address = r["address"] as string;
    if (typeof r["city"] === "string") place.city = r["city"] as string;
    if (typeof r["state"] === "string") place.state = r["state"] as string;
    if (typeof r["countryCode"] === "string") place.countryCode = r["countryCode"] as string;
    if (typeof r["phone"] === "string") place.phone = r["phone"] as string;
    if (typeof r["website"] === "string") place.website = r["website"] as string;
    if (typeof r["totalScore"] === "number") place.totalScore = r["totalScore"] as number;
    if (typeof r["reviewsCount"] === "number") place.reviewsCount = r["reviewsCount"] as number;
    if (typeof r["categoryName"] === "string") place.categoryName = r["categoryName"] as string;
    if (Array.isArray(r["categories"])) place.categories = (r["categories"] as unknown[]).filter(
      (c): c is string => typeof c === "string",
    );
    if (typeof r["location"] === "object" && r["location"] !== null) {
      const loc = r["location"] as Record<string, unknown>;
      place.location = {};
      if (typeof loc["lat"] === "number") place.location.lat = loc["lat"] as number;
      if (typeof loc["lng"] === "number") place.location.lng = loc["lng"] as number;
    }
    places.push(place);
  }

  log.info({ runId, places: places.length }, "apify: results fetched");
  return ok(places);
}
