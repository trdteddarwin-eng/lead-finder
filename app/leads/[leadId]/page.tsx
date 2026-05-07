import Link from "next/link";
import { notFound } from "next/navigation";

import { supabase } from "@/lib/supabase";
import ChatPanel from "@/components/chat-panel";
import type { LeadCard as LeadCardData } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function LeadPage({
  params,
}: {
  params: Promise<{ leadId: string }>;
}) {
  const { leadId } = await params;
  const sb = supabase();
  const { data: lead } = await sb
    .from("leads")
    .select(
      "id, business_name, domain, city, state, phone, website, google_rating, google_review_count, owner_name, owner_email, owner_email_status, primary_category, formatted_address",
    )
    .eq("id", leadId)
    .maybeSingle<LeadCardData>();
  if (!lead) notFound();

  const status: "verified" | "guess" | "failed" | "unknown" =
    lead.owner_email_status ?? "unknown";

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--color-paper)]">
      <LeadHeader />

      <main className="flex-1">
        {/* Editorial title spread */}
        <section className="border-b border-[var(--color-rule-soft)]">
          <div className="max-w-[1200px] mx-auto px-6 lg:px-10 py-14 grid grid-cols-1 lg:grid-cols-12 gap-x-8 gap-y-6 items-end">
            <div className="lg:col-span-8">
              <p className="eyebrow mb-4">
                Lead dossier{" "}
                {lead.primary_category ? `· ${lead.primary_category}` : ""}
              </p>
              <h1
                className="display text-[clamp(2.25rem,4.5vw,4rem)] leading-[1.05]"
                style={{ fontWeight: 400 }}
              >
                {lead.business_name}
              </h1>
              <p className="mt-3 text-[15px] text-[var(--color-text-secondary)]">
                {lead.formatted_address ??
                  [lead.city, lead.state].filter(Boolean).join(", ")}
              </p>
            </div>
            <dl className="lg:col-span-4 grid grid-cols-2 gap-x-4 gap-y-2 font-mono text-[12px]">
              <Stat label="Owner" value={lead.owner_name ?? "—"} />
              <Stat
                label="Email"
                value={lead.owner_email ?? "—"}
                accent={status === "verified" ? "success" : undefined}
              />
              <Stat label="Phone" value={lead.phone ?? "—"} />
              <Stat label="Domain" value={lead.domain ?? "—"} />
              <Stat
                label="Google"
                value={
                  lead.google_rating !== null
                    ? `${lead.google_rating}★ (${lead.google_review_count ?? 0})`
                    : "—"
                }
              />
              <Stat label="Status" value={status} />
            </dl>
          </div>
        </section>

        <section>
          <div className="max-w-[1200px] mx-auto px-6 lg:px-10 py-12">
            <ChatPanel leadId={lead.id} />
          </div>
        </section>
      </main>
    </div>
  );
}

function LeadHeader() {
  return (
    <header className="border-b border-[var(--color-rule-soft)]">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between">
        <Link
          href="/"
          aria-label="LeadFinder — home"
          className="flex items-baseline gap-2"
        >
          <span
            className="display text-[22px] leading-none"
            style={{ fontWeight: 500 }}
          >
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

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: "success" | undefined;
}) {
  return (
    <>
      <dt className="text-[var(--color-text-tertiary)] uppercase tracking-[0.14em] text-[10.5px]">
        {label}
      </dt>
      <dd
        className="text-right text-[var(--color-ink)] truncate"
        title={value}
        data-numeric
        style={accent === "success" ? { color: "var(--color-success)" } : undefined}
      >
        {value}
      </dd>
    </>
  );
}
