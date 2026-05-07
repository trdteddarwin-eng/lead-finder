/**
 * POST /api/verify-email
 * Body: { email }
 *
 * Cheap pre-check before the gate: validates format + DNS MX records.
 * Ported verbatim from the legacy `verify-email.js`, just typed.
 */
import { NextResponse } from "next/server";
import { z } from "zod";
import { promises as dnsPromises } from "node:dns";

import { newRequestId, withRequestId } from "@/lib/logger";
import { jsonError, jsonOk } from "@/lib/http";
import { apiErr } from "@/lib/result";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({ email: z.string() });

const FORMAT_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: Request): Promise<NextResponse> {
  const requestId = newRequestId();
  const log = withRequestId(requestId);

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return jsonError(apiErr("validation", "invalid JSON"), requestId);
  }
  const parsed = Body.safeParse(raw);
  if (!parsed.success) {
    return jsonError(apiErr("validation", "invalid email"), requestId);
  }
  const { email } = parsed.data;

  if (!FORMAT_RE.test(email)) {
    return jsonOk({ valid: false, reason: "Invalid email format" }, requestId);
  }

  const domain = email.split("@")[1];
  if (!domain) return jsonOk({ valid: false, reason: "Invalid email format" }, requestId);

  try {
    const mx = await dnsPromises.resolveMx(domain);
    if (mx && mx.length > 0) {
      return jsonOk({ valid: true, reason: "MX records found" }, requestId);
    }
    return jsonOk({ valid: false, reason: "No MX records for domain" }, requestId);
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code ?? "";
    log.debug({ code, domain }, "verify-email: dns failure");
    if (code === "ENOTFOUND" || code === "ENODATA") {
      return jsonOk({ valid: false, reason: "Domain does not exist" }, requestId);
    }
    return jsonOk({ valid: false, reason: "DNS lookup failed" }, requestId);
  }
}
