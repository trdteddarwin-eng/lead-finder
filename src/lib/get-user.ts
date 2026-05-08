/**
 * Server-only helper. Reads the current Supabase user + session from
 * the request cookies. Use from Server Components, Server Actions, and
 * Route Handlers. Returns nulls when no session is present (no throw).
 *
 * Note: prefer `getUser()` for auth checks because it round-trips to
 * Supabase and validates the JWT. `getSession()` only reads the cookie.
 */
import type { Session, User } from "@supabase/supabase-js";

import { createSupabaseServerClient } from "@/lib/supabase-server";

export interface CurrentAuth {
  user: User | null;
  session: Session | null;
}

export async function getCurrentUser(): Promise<CurrentAuth> {
  const sb = await createSupabaseServerClient();

  // getUser() validates the JWT against Supabase — trustable for auth gates.
  const {
    data: { user },
  } = await sb.auth.getUser();
  const {
    data: { session },
  } = await sb.auth.getSession();

  return { user, session };
}
