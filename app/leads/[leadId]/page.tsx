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

  return (
    <div className="min-h-screen">
      <header className="border-b border-[var(--color-border)]">
        <div className="max-w-6xl mx-auto px-6 py-5 flex justify-between">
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

      <main className="max-w-6xl mx-auto px-6 py-10 grid md:grid-cols-[1fr_2fr] gap-8">
        <aside className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl p-6 self-start">
          <h1 className="text-xl font-semibold">{lead.business_name}</h1>
          <p className="mt-1 text-sm text-[var(--color-muted)]">
            {lead.formatted_address ??
              [lead.city, lead.state].filter(Boolean).join(", ")}
          </p>
          <div className="mt-6 space-y-3 text-sm">
            <Row label="Owner" value={lead.owner_name ?? "—"} />
            <Row label="Email" value={lead.owner_email ?? "—"} />
            <Row label="Phone" value={lead.phone ?? "—"} />
            <Row label="Website" value={lead.domain ?? "—"} />
            <Row
              label="Google"
              value={
                lead.google_rating !== null
                  ? `${lead.google_rating}★ (${lead.google_review_count ?? 0})`
                  : "—"
              }
            />
          </div>
        </aside>
        <ChatPanel leadId={lead.id} />
      </main>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3 border-b border-[var(--color-border)] pb-2 last:border-0">
      <span className="text-[var(--color-muted)]">{label}</span>
      <span className="font-medium truncate" title={value}>
        {value}
      </span>
    </div>
  );
}
