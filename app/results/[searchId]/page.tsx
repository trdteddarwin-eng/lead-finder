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

  const tierLabel =
    searchRow.cache_tier === 1
      ? "tier-1 cache"
      : searchRow.cache_tier === 2
      ? "tier-2 corpus"
      : "tier-3 fresh";

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--color-paper)]">
      <ResultsHeader />

      <main className="flex-1">
        {/* Editorial spread header */}
        <section className="border-b border-[var(--color-rule-soft)]">
          <div className="max-w-[1200px] mx-auto px-6 lg:px-10 py-16 grid grid-cols-1 lg:grid-cols-12 gap-x-8 gap-y-8 items-end">
            <div className="lg:col-span-8">
              <p className="eyebrow mb-4">Results · {cards.length} owners</p>
              <h1
                className="display text-[clamp(2.25rem,4.5vw,4rem)] leading-[1.05]"
                style={{ fontWeight: 400 }}
              >
                {searchRow.industry}{" "}
                <em
                  className="display-italic"
                  style={{ fontStyle: "italic", color: "var(--color-ember)" }}
                >
                  in {searchRow.location}
                </em>
              </h1>
            </div>
            <dl className="lg:col-span-4 grid grid-cols-2 gap-x-4 gap-y-2 font-mono text-[12px]">
              <Stat label="Cache" value={tierLabel} />
              <Stat
                label="Latency"
                value={`${searchRow.duration_ms ?? 0}ms`}
              />
              <Stat label="Leads" value={String(cards.length)} />
              <Stat
                label="Partial reuse"
                value={String(searchRow.cache_partial_count ?? 0)}
              />
            </dl>
          </div>
        </section>

        {/* Lead cards — magazine stack, hairlines between */}
        <section>
          <div className="max-w-[1200px] mx-auto px-6 lg:px-10">
            {cards.length === 0 ? (
              <div className="py-24 text-center">
                <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[var(--color-text-secondary)]">
                  No leads on this search
                </p>
              </div>
            ) : (
              <ol className="card-stack">
                {cards.map((lead, i) => (
                  <li key={lead.id}>
                    <LeadCard lead={lead} index={i} />
                  </li>
                ))}
              </ol>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

function ResultsHeader() {
  return (
    <header className="border-b border-[var(--color-rule-soft)]">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between">
        <Link href="/" aria-label="LeadFinder — home" className="flex items-baseline gap-2">
          <span className="display text-[22px] leading-none" style={{ fontWeight: 500 }}>
            LeadFinder
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--color-ember)] translate-y-[-2px]">
            Beta
          </span>
        </Link>
        <Link
          href="/"
          className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--color-text-secondary)] hover:text-[var(--color-ink)] transition-colors"
        >
          New search →
        </Link>
      </div>
    </header>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-[var(--color-text-tertiary)] uppercase tracking-[0.14em] text-[10.5px]">
        {label}
      </dt>
      <dd
        className="text-right text-[var(--color-ink)] truncate"
        data-numeric
        title={value}
      >
        {value}
      </dd>
    </>
  );
}
