/**
 * POST /api/enrich/[leadId]
 *
 * Idempotent: skips if last_enriched_at < LEAD_DOCUMENT_TTL_DAYS.
 * Pass `?force=1` to override the TTL gate (useful for the admin trigger).
 */
import { NextResponse } from "next/server";
import { z } from "zod";

import { enrichLead } from "@/services/enrichment";
import { newRequestId, withRequestId } from "@/lib/logger";
import { jsonError, jsonOk } from "@/lib/http";
import { apiErr } from "@/lib/result";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const ParamSchema = z.object({ leadId: z.string().uuid() });

export async function POST(
  req: Request,
  { params }: { params: Promise<{ leadId: string }> },
): Promise<NextResponse> {
  const requestId = newRequestId();
  const log = withRequestId(requestId);

  const resolved = await params;
  const parsed = ParamSchema.safeParse(resolved);
  if (!parsed.success) {
    return jsonError(apiErr("validation", "leadId must be uuid"), requestId);
  }

  const url = new URL(req.url);
  const force = url.searchParams.get("force") === "1";

  const result = await enrichLead(parsed.data.leadId, requestId, { force });
  if (result.isErr()) {
    const e = result.error;
    if (e.kind === "lead_not_found") {
      return jsonError(apiErr("not_found", e.message), requestId);
    }
    return jsonError(apiErr("internal", e.message), requestId);
  }
  log.info({ summary: result.value }, "enrich: done");
  return jsonOk(result.value, requestId);
}
