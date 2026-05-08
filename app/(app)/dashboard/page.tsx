// PLACEHOLDER — restyled when Stitch designs land
import Link from "next/link";

import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getCurrentUser } from "@/lib/get-user";

export const dynamic = "force-dynamic";

interface SearchRow {
  id: string;
  industry: string | null;
  location: string | null;
  leads_found: number | null;
  cache_tier: number | null;
  created_at: string;
}

interface SavedJoinRow {
  lead_id: string;
  created_at: string;
  leads:
    | {
        id: string;
        business_name: string;
        city: string | null;
        state: string | null;
        owner_email: string | null;
      }
    | null;
}

export default async function DashboardHome() {
  const { user } = await getCurrentUser();
  if (!user) return null; // layout handles redirect

  const sb = await createSupabaseServerClient();

  const [{ data: searches }, { data: saved }] = await Promise.all([
    sb
      .from("searches")
      .select("id, industry, location, leads_found, cache_tier, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5),
    sb
      .from("saved_leads")
      .select(
        "lead_id, created_at, leads:leads(id, business_name, city, state, owner_email)",
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const searchRows = (searches ?? []) as SearchRow[];
  const savedRows = (saved ?? []) as unknown as SavedJoinRow[];

  return (
    <div className="flex flex-col gap-8 max-w-3xl">
      <section>
        <h2 className="text-base font-semibold mb-3">Last 5 searches</h2>
        {searchRows.length === 0 ? (
          <p className="text-sm text-gray-600">
            No searches yet.{" "}
            <Link href="/" className="underline">
              Run one
            </Link>
            .
          </p>
        ) : (
          <ul className="border border-gray-200 rounded divide-y divide-gray-200">
            {searchRows.map((s) => (
              <li key={s.id} className="px-3 py-2 text-sm flex justify-between">
                <span>
                  {s.industry} <span className="text-gray-400">in</span>{" "}
                  {s.location}
                </span>
                <span className="text-gray-500">
                  {s.leads_found ?? 0} leads · tier {s.cache_tier ?? "?"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="text-base font-semibold mb-3">Saved leads</h2>
        {savedRows.length === 0 ? (
          <p className="text-sm text-gray-600">No saved leads yet.</p>
        ) : (
          <ul className="border border-gray-200 rounded divide-y divide-gray-200">
            {savedRows.map((row) => (
              <li
                key={row.lead_id}
                className="px-3 py-2 text-sm flex justify-between"
              >
                <span>{row.leads?.business_name ?? "Unknown"}</span>
                <span className="text-gray-500">
                  {[row.leads?.city, row.leads?.state].filter(Boolean).join(", ")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
