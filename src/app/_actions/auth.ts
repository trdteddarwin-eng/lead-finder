/**
 * Auth server actions: magic-link sign-in and sign-out.
 *
 * Magic-link is the same flow whether the user is "signing up" or
 * "signing in" — Supabase creates the auth.users row on first link
 * click, and our `handle_new_user()` trigger seeds a profiles row.
 */
"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { createSupabaseServerClient } from "@/lib/supabase-server";
import { publicEnv } from "@/lib/env";

const EmailSchema = z.object({ email: z.string().email().max(254) });

export type AuthActionResult =
  | { ok: true }
  | { ok: false; error: string };

export async function signInWithMagicLink(
  formData: FormData,
): Promise<AuthActionResult> {
  const parsed = EmailSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { ok: false, error: "Enter a valid email address." };
  }

  const sb = await createSupabaseServerClient();
  const { error } = await sb.auth.signInWithOtp({
    email: parsed.data.email,
    options: {
      emailRedirectTo: `${publicEnv.APP_URL}/auth/callback`,
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function signOut(): Promise<void> {
  const sb = await createSupabaseServerClient();
  await sb.auth.signOut();
  redirect("/sign-in");
}
