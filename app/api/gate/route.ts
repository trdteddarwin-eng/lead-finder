/**
 * POST /api/gate
 * Body: { email }
 *
 * Combines:
 *  - Upstash sliding-window rate-limit per email (1/day)
 *  - Upstash sliding-window rate-limit per IP    (3/day)
 *  - Legacy `demo_users` row insert (back-compat with old admin panel)
 *
 * Response: { allowed: boolean, reason?: string, remaining?: number }
 */
import { NextResponse } from "next/server";
import { z } from "zod";

import { emailLimiter, ipLimiter } from "@/lib/upstash";
import { supabase } from "@/lib/supabase";
import { newRequestId, withRequestId } from "@/lib/logger";
import { getRequestIp, jsonError, jsonOk } from "@/lib/http";
import { apiErr } from "@/lib/result";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Body = z.object({
  email: z.string().email(),
});

export async function POST(req: Request): Promise<NextResponse> {
  const requestId = newRequestId();
  const log = withRequestId(requestId);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError(apiErr("validation", "invalid JSON body"), requestId);
  }
  const parsed = Body.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      apiErr("validation", "invalid request", {
        kind: "validation",
        message: "invalid request",
      }),
      requestId,
    );
  }
  const { email } = parsed.data;
  const ip = getRequestIp(req) ?? "unknown";

  log.info({ email, ip }, "gate: check");

  // Email gate
  const emailRes = await emailLimiter().limit(email);
  if (!emailRes.success) {
    return NextResponse.json(
      {
        ok: true,
        data: {
          allowed: false,
          reason: "email_already_used",
          remaining: emailRes.remaining,
        },
        requestId,
      },
      { status: 200 },
    );
  }

  // IP gate
  const ipRes = await ipLimiter().limit(ip);
  if (!ipRes.success) {
    return NextResponse.json(
      {
        ok: true,
        data: {
          allowed: false,
          reason: "ip_daily_limit",
          remaining: ipRes.remaining,
        },
        requestId,
      },
      { status: 200 },
    );
  }

  // Best-effort legacy insert. Don't fail the request if this errors.
  try {
    await supabase().from("demo_users").insert({
      email,
      ip_address: ip === "unknown" ? null : ip,
    });
  } catch (e) {
    log.warn({ err: e instanceof Error ? e.message : "unknown" }, "gate: legacy insert failed");
  }

  return jsonOk(
    { allowed: true, remaining: Math.min(emailRes.remaining, ipRes.remaining) },
    requestId,
  );
}
