/**
 * Browser-side Supabase client. Reads/writes session cookies via
 * `@supabase/ssr`'s createBrowserClient so the same session is shared
 * with the server (middleware, server actions, RSCs).
 *
 * Safe to import from client components.
 */
"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

import { publicEnv } from "@/lib/env";

let cached: SupabaseClient | null = null;

export function createSupabaseBrowserClient(): SupabaseClient {
  if (cached) return cached;
  cached = createBrowserClient(publicEnv.SUPABASE_URL, publicEnv.SUPABASE_ANON_KEY);
  return cached;
}
