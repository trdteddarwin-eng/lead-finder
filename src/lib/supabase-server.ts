/**
 * Cookie-based Supabase client for Server Components, Server Actions,
 * and Route Handlers. Uses `@supabase/ssr` so the auth session is read
 * from the request cookies and refreshed back into the response.
 *
 * Use this when you need RLS-aware reads/writes scoped to the signed-in
 * user. For service-role (RLS-bypass) operations, keep using
 * `@/lib/supabase` (the existing service-role client).
 */
import { cookies } from "next/headers";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

import { publicEnv } from "@/lib/env";

export async function createSupabaseServerClient(): Promise<SupabaseClient> {
  const cookieStore = await cookies();
  return createServerClient(publicEnv.SUPABASE_URL, publicEnv.SUPABASE_ANON_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        // In RSCs the cookie store is read-only — set() throws.
        // We swallow the error: middleware refreshes the session each
        // request, so the client cookies stay fresh in practice.
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options as CookieOptions);
          }
        } catch {
          // RSC: cookies() is read-only — ignore.
        }
      },
    },
  });
}
