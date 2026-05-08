/**
 * Profile server actions: update full_name and delete account.
 *
 * - updateProfile: writes to `profiles` via the user's RLS-scoped client,
 *   so RLS guarantees the user can only edit their own row.
 * - deleteAccount: uses the SERVICE-ROLE client to delete the auth.users
 *   row (cascades to profiles + saved_leads via FK ON DELETE CASCADE).
 *   The user-scoped client cannot delete itself from auth.users.
 */
"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createSupabaseServerClient } from "@/lib/supabase-server";
import { supabase as supabaseAdmin } from "@/lib/supabase";

const ProfileSchema = z.object({
  full_name: z.string().trim().min(1).max(120),
});

export type ProfileActionResult =
  | { ok: true }
  | { ok: false; error: string };

export async function updateProfile(
  formData: FormData,
): Promise<ProfileActionResult> {
  const parsed = ProfileSchema.safeParse({
    full_name: formData.get("full_name"),
  });
  if (!parsed.success) {
    return { ok: false, error: "Name must be 1-120 characters." };
  }

  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { ok: false, error: "Not authenticated." };

  const { error } = await sb
    .from("profiles")
    .update({ full_name: parsed.data.full_name, updated_at: new Date().toISOString() })
    .eq("id", user.id);

  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard/settings");
  return { ok: true };
}

export async function deleteAccount(): Promise<void> {
  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) {
    redirect("/sign-in");
    return;
  }

  // Service-role client — only this can delete from auth.users.
  // FK cascades will clean up profiles + saved_leads + searches.user_id (set null).
  const admin = supabaseAdmin();
  await admin.auth.admin.deleteUser(user.id);

  // Sign out current cookies after the user row is gone.
  await sb.auth.signOut();
  redirect("/");
}
