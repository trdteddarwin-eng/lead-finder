import Link from "next/link";

import type { LeadCard as LeadCardData } from "@/lib/types";

export default function LeadCard({ lead }: { lead: LeadCardData }) {
  const verified = lead.owner_email_status === "verified";
  return (
    <article className="bg-[var(--color-card)] border border-[var(--color-border)] rounded-xl p-6 flex flex-col gap-4">
      <header>
        <h3 className="text-lg font-semibold">{lead.business_name}</h3>
        <p className="text-sm text-[var(--color-muted)]">
          {lead.formatted_address ??
            [lead.city, lead.state].filter(Boolean).join(", ")}
        </p>
      </header>

      <dl className="text-sm grid grid-cols-2 gap-y-2">
        <Field label="Owner" value={lead.owner_name ?? "—"} />
        <Field
          label="Email"
          value={lead.owner_email ?? "—"}
          accent={
            verified
              ? "var(--color-accent-2)"
              : lead.owner_email_status === "guess"
              ? "var(--color-accent)"
              : undefined
          }
        />
        <Field label="Phone" value={lead.phone ?? "—"} />
        <Field label="Website" value={lead.domain ?? "—"} />
        <Field
          label="Google"
          value={
            lead.google_rating !== null
              ? `${lead.google_rating}★ (${lead.google_review_count ?? 0})`
              : "—"
          }
        />
        <Field
          label="Email status"
          value={lead.owner_email_status ?? "unknown"}
        />
      </dl>

      <Link
        href={`/leads/${lead.id}`}
        className="mt-auto inline-flex items-center justify-center px-4 py-2 rounded-lg border border-[var(--color-accent)] text-[var(--color-accent)] hover:bg-[var(--color-accent)] hover:text-black transition-colors"
      >
        Ask anything about this lead -&gt;
      </Link>
    </article>
  );
}

function Field({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: string | undefined;
}) {
  return (
    <>
      <dt className="text-[var(--color-muted)]">{label}</dt>
      <dd
        className="font-medium truncate"
        style={accent ? { color: accent } : undefined}
        title={value}
      >
        {value}
      </dd>
    </>
  );
}
