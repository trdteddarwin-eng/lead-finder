/**
 * Saved-leads server actions. RLS enforces ownership at the DB level —
 * these actions still validate input and require an authenticated user
 * because we want clean error messages and `revalidatePath` cache busts.
 */
"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createSupabaseServerClient } from "@/lib/supabase-server";

const UuidSchema = z.string().uuid();
const NoteSchema = z.string().max(2000);

export type ActionResult =
  | { ok: true }
  | { ok: false; error: string };

async function requireUserId(): Promise<
  { ok: true; userId: string } | { ok: false; error: string }
> {
  const sb = await createSupabaseServerClient();
  const {
    data: { user },
  } = await sb.auth.getUser();
  if (!user) return { ok: false, error: "Not authenticated." };
  return { ok: true, userId: user.id };
}

export async function saveLead(leadId: string): Promise<ActionResult> {
  const parsed = UuidSchema.safeParse(leadId);
  if (!parsed.success) return { ok: false, error: "Invalid lead id." };

  const auth = await requireUserId();
  if (!auth.ok) return auth;

  const sb = await createSupabaseServerClient();
  const { error } = await sb
    .from("saved_leads")
    .insert({ user_id: auth.userId, lead_id: parsed.data });

  // 23505 = unique_violation — already saved is a no-op success.
  if (error && error.code !== "23505") {
    return { ok: false, error: error.message };
  }
  revalidatePath("/dashboard/saved");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function unsaveLead(leadId: string): Promise<ActionResult> {
  const parsed = UuidSchema.safeParse(leadId);
  if (!parsed.success) return { ok: false, error: "Invalid lead id." };

  const auth = await requireUserId();
  if (!auth.ok) return auth;

  const sb = await createSupabaseServerClient();
  const { error } = await sb
    .from("saved_leads")
    .delete()
    .eq("user_id", auth.userId)
    .eq("lead_id", parsed.data);

  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard/saved");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function updateNote(
  leadId: string,
  note: string,
): Promise<ActionResult> {
  const lead = UuidSchema.safeParse(leadId);
  if (!lead.success) return { ok: false, error: "Invalid lead id." };
  const parsedNote = NoteSchema.safeParse(note);
  if (!parsedNote.success) return { ok: false, error: "Note too long." };

  const auth = await requireUserId();
  if (!auth.ok) return auth;

  const sb = await createSupabaseServerClient();
  const { error } = await sb
    .from("saved_leads")
    .update({ notes: parsedNote.data })
    .eq("user_id", auth.userId)
    .eq("lead_id", lead.data);

  if (error) return { ok: false, error: error.message };
  revalidatePath("/dashboard/saved");
  return { ok: true };
}
