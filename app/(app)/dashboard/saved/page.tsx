// PLACEHOLDER — restyled when Stitch designs land
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getCurrentUser } from "@/lib/get-user";
import { unsaveLead } from "@/app/_actions/saved-leads";

export const dynamic = "force-dynamic";

interface SavedRow {
  id: string;
  lead_id: string;
  notes: string | null;
  created_at: string;
  leads:
    | {
        id: string;
        business_name: string;
        city: string | null;
        state: string | null;
        owner_email: string | null;
        owner_name: string | null;
        website: string | null;
      }
    | null;
}

async function removeAction(formData: FormData): Promise<void> {
  "use server";
  const id = formData.get("lead_id");
  if (typeof id !== "string") return;
  await unsaveLead(id);
}

export default async function SavedPage() {
  const { user } = await getCurrentUser();
  if (!user) return null;

  const sb = await createSupabaseServerClient();
  const { data } = await sb
    .from("saved_leads")
    .select(
      "id, lead_id, notes, created_at, leads:leads(id, business_name, city, state, owner_email, owner_name, website)",
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  const rows = (data ?? []) as unknown as SavedRow[];

  return (
    <div className="max-w-3xl">
      <h2 className="text-base font-semibold mb-3">Saved leads</h2>
      {rows.length === 0 ? (
        <p className="text-sm text-gray-600">No saved leads yet.</p>
      ) : (
        <ul className="border border-gray-200 rounded divide-y divide-gray-200">
          {rows.map((row) => (
            <li
              key={row.id}
              className="px-3 py-3 text-sm flex items-start justify-between gap-4"
            >
              <div className="flex-1">
                <div className="font-medium">
                  {row.leads?.business_name ?? "Unknown"}
                </div>
                <div className="text-gray-500">
                  {[row.leads?.city, row.leads?.state]
                    .filter(Boolean)
                    .join(", ") || "—"}
                </div>
                {row.leads?.owner_email ? (
                  <div className="text-gray-700">
                    {row.leads.owner_name
                      ? `${row.leads.owner_name} · `
                      : ""}
                    {row.leads.owner_email}
                  </div>
                ) : null}
                {row.notes ? (
                  <div className="text-gray-600 italic mt-1">{row.notes}</div>
                ) : null}
              </div>
              <form action={removeAction}>
                <input type="hidden" name="lead_id" value={row.lead_id} />
                <button
                  type="submit"
                  className="text-xs border border-gray-300 rounded px-2 py-1 hover:bg-gray-50"
                >
                  Remove
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
