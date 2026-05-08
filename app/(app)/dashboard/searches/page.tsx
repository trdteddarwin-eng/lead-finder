// PLACEHOLDER — restyled when Stitch designs land
import Link from "next/link";

import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getCurrentUser } from "@/lib/get-user";

export const dynamic = "force-dynamic";

const SORT_KEYS = ["created_at", "industry", "location", "leads_found", "cache_tier"] as const;
type SortKey = (typeof SORT_KEYS)[number];
type SortDir = "asc" | "desc";

interface SearchRow {
  id: string;
  industry: string | null;
  location: string | null;
  leads_found: number | null;
  cache_tier: number | null;
  created_at: string;
}

function parseSort(value: string | undefined): SortKey {
  if (value && (SORT_KEYS as readonly string[]).includes(value)) {
    return value as SortKey;
  }
  return "created_at";
}

function parseDir(value: string | undefined): SortDir {
  return value === "asc" ? "asc" : "desc";
}

interface SortLinkProps {
  sortKey: SortKey;
  current: SortKey;
  dir: SortDir;
  label: string;
}

function SortLink({ sortKey, current, dir, label }: SortLinkProps) {
  const nextDir: SortDir = current === sortKey && dir === "asc" ? "desc" : "asc";
  const arrow = current === sortKey ? (dir === "asc" ? " ↑" : " ↓") : "";
  return (
    <Link
      href={`/dashboard/searches?sort=${sortKey}&dir=${nextDir}`}
      className="underline"
    >
      {label}
      {arrow}
    </Link>
  );
}

interface PageProps {
  searchParams: Promise<{ sort?: string; dir?: string }>;
}

export default async function SearchesPage({ searchParams }: PageProps) {
  const sp = await searchParams;
  const sort = parseSort(sp.sort);
  const dir = parseDir(sp.dir);

  const { user } = await getCurrentUser();
  if (!user) return null;

  const sb = await createSupabaseServerClient();
  const { data } = await sb
    .from("searches")
    .select("id, industry, location, leads_found, cache_tier, created_at")
    .eq("user_id", user.id)
    .order(sort, { ascending: dir === "asc" })
    .limit(200);

  const rows = (data ?? []) as SearchRow[];

  return (
    <div className="max-w-4xl">
      <h2 className="text-base font-semibold mb-3">Searches</h2>
      <table className="w-full text-sm border border-gray-200">
        <thead className="bg-gray-50 text-left">
          <tr>
            <th className="px-3 py-2 border-b border-gray-200">
              <SortLink sortKey="created_at" current={sort} dir={dir} label="Date" />
            </th>
            <th className="px-3 py-2 border-b border-gray-200">
              <SortLink sortKey="industry" current={sort} dir={dir} label="Industry" />
            </th>
            <th className="px-3 py-2 border-b border-gray-200">
              <SortLink sortKey="location" current={sort} dir={dir} label="Location" />
            </th>
            <th className="px-3 py-2 border-b border-gray-200">
              <SortLink sortKey="leads_found" current={sort} dir={dir} label="Leads" />
            </th>
            <th className="px-3 py-2 border-b border-gray-200">
              <SortLink sortKey="cache_tier" current={sort} dir={dir} label="Tier" />
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-3 py-6 text-center text-gray-500">
                No searches yet.
              </td>
            </tr>
          ) : (
            rows.map((r) => (
              <tr key={r.id} className="border-b border-gray-100">
                <td className="px-3 py-2 text-gray-600">
                  {new Date(r.created_at).toLocaleString()}
                </td>
                <td className="px-3 py-2">{r.industry ?? "—"}</td>
                <td className="px-3 py-2">{r.location ?? "—"}</td>
                <td className="px-3 py-2">{r.leads_found ?? 0}</td>
                <td className="px-3 py-2">{r.cache_tier ?? "—"}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
