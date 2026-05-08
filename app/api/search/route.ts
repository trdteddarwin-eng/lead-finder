/**
 * POST /api/search
 * Body: { email, industry, location }
 * Returns: { search_id, leads: LeadCard[], cache_tier, cache_partial_count, total_scraped }
 *
 * Calls the 3-tier cache flow in `src/services/search.ts`.
 * Rate-limit is enforced by /api/gate, called by the client first.
 */
import { NextResponse } from "next/server";
import { z } from "zod";

import { runSearch } from "@/services/search";
import { newRequestId, withRequestId } from "@/lib/logger";
import { getRequestIp, jsonError, jsonOk } from "@/lib/http";
import { apiErr } from "@/lib/result";
import { getCurrentUser } from "@/lib/get-user";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const Body = z.object({
  email: z.string().email(),
  industry: z.string().min(2).max(100),
  location: z.string().min(2).max(100),
});

export async function POST(req: Request): Promise<NextResponse> {
  const requestId = newRequestId();
  const log = withRequestId(requestId);
  const t0 = Date.now();

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return jsonError(apiErr("validation", "invalid JSON"), requestId);
  }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) {
    return jsonError(apiErr("validation", "missing or invalid fields"), requestId);
  }

  const { email, industry, location } = parsed.data;
  const ip = getRequestIp(req);

  // Optional auth — anonymous demo flow still works.
  const { user } = await getCurrentUser();
  const userId = user?.id ?? null;

  log.info({ email, industry, location, userId }, "search: incoming");

  const result = await runSearch({
    email,
    ip,
    industry,
    location,
    requestId,
    userId,
  });

  if (result.isErr()) {
    const e = result.error;
    if (e.kind === "no_results") {
      return jsonError(apiErr("not_found", e.message), requestId);
    }
    if (e.kind === "upstream") {
      return jsonError(
        apiErr("upstream", e.message, { kind: "upstream", message: e.message, service: e.service }),
        requestId,
      );
    }
    return jsonError(apiErr("internal", e.message), requestId);
  }

  const r = result.value;
  log.info(
    { tier: r.cacheTier, leads: r.leads.length, durationMs: Date.now() - t0 },
    "search: ok",
  );

  return jsonOk(
    {
      search_id: r.searchId,
      leads: r.leads,
      cache_tier: r.cacheTier,
      cache_partial_count: r.cachePartialCount,
      total_scraped: r.totalScraped,
      duration_ms: r.durationMs,
    },
    requestId,
  );
}
