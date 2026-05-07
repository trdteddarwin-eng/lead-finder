/**
 * HTTP helpers for Next.js App Router route handlers.
 * - getRequestIp: parses x-forwarded-for / x-real-ip
 * - jsonError / jsonOk: consistent response shapes
 */
import { NextResponse } from "next/server";

import { type ApiError, statusForError } from "@/lib/result";

export function getRequestIp(req: Request): string | null {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const xr = req.headers.get("x-real-ip");
  if (xr) return xr;
  return null;
}

export function jsonError(error: ApiError, requestId: string): NextResponse {
  return NextResponse.json(
    { ok: false, error, requestId },
    { status: statusForError(error) },
  );
}

export function jsonOk<T>(data: T, requestId: string): NextResponse {
  return NextResponse.json({ ok: true, data, requestId });
}
