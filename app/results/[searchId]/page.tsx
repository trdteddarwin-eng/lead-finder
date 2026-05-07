import Link from "next/link";
import { notFound } from "next/navigation";

import { supabase } from "@/lib/supabase";
import LeadCard from "@/components/lead-card";
import type { LeadCard as LeadCardData } from "@/lib/types";

export const dynamic = "force-dynamic";

type SearchRow = {
  id: string;
  industry: string;
  location: string;
  cache_tier: number | null;
  cache_partial_count: number | null;
  leads_found: number | null;
  duration_ms: number | null;
};

interface JoinedRow {
  rank: number;
  leads: LeadCardData | LeadCardData[];
}

export default async function ResultsPage({
  params,
}: {
  params: Promise<{ searchId: string }>;
}) {
  const { searchId } = await params;
  const sb = supabase();

  const { data: searchRow } = await sb
    .from("searches")
    .select(
      "id, industry, location, cache_tier, cache_partial_count, leads_found, duration_ms",
    )
    .eq("id", searchId)
    .maybeSingle<SearchRow>();
  if (!searchRow) notFound();

  const { data: joinedRaw } = await sb
    .from("search_leads")
    .select(
      "rank, leads!inner(id, business_name, domain, city, state, formatted_address, primary_category, phone, website, google_rating, google_review_count, owner_name, owner_email, owner_email_status)",
    )
    .eq("search_id", searchId)
    .order("rank", { ascending: true });

  const cards: LeadCardData[] = (joinedRaw ?? []).flatMap((row: JoinedRow) =>
    Array.isArray(row.leads) ? row.leads : [row.leads],
  );

  return (
    <div className="min-h-screen">
      <header className="border-b border-[var(--color-border)]">
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
          <Link href="/" className="font-semibold">
            LeadFinder
          </Link>
          <Link
            href="/"
            className="text-sm text-[var(--color-muted)] hover:text-[var(--color-fg)]"
          >
            New search
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12">
        <h1 className="text-2xl md:text-3xl font-semibold">
          {searchRow.industry} in {searchRow.location}
        </h1>
        <p className="mt-2 text-sm text-[var(--color-muted)]">
          {cards.length} owners found ·{" "}
          {searchRow.cache_tier === 1
            ? "tier-1 cache (instant)"
            : searchRow.cache_tier === 2
            ? "tier-2 corpus reuse"
            : "tier-3 fresh scrape"}{" "}
          · {searchRow.duration_ms ?? 0}ms
        </p>

        <div className="mt-8 grid md:grid-cols-3 gap-5">
          {cards.map((lead) => (
            <LeadCard key={lead.id} lead={lead} />
          ))}
        </div>
      </main>
    </div>
  );
}
