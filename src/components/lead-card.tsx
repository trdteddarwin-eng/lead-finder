import Link from "next/link";

import type { LeadCard as LeadCardData } from "@/lib/types";

/**
 * Lead card — magazine-spread row.
 *
 * No box. Hairline rules carry the structure (top + bottom by default; in the
 * `card-stack` parent only the inter-row hairline appears). Asymmetric grid:
 * cols 1-8 = identity (mono index, serif name, address), cols 9-12 = contact
 * data (Plex Mono, tabular). Single ember-tinted text-link for the CTA — never
 * a button.
 */
export default function LeadCard({
  lead,
  index,
}: {
  lead: LeadCardData;
  index: number;
}) {
  const status: "verified" | "guess" | "failed" | "unknown" =
    lead.owner_email_status ?? "unknown";

  return (
    <article className="grid grid-cols-1 md:grid-cols-12 gap-x-8 gap-y-5 py-10">
      {/* Left — cols 1-8 — identity */}
      <header className="md:col-span-8 flex gap-6">
        <span
          aria-hidden
          className="font-mono text-[12px] tracking-[0.14em] text-[var(--color-text-tertiary)] pt-2 min-w-[2.5ch]"
          data-numeric
        >
          {String(index + 1).padStart(2, "0")}
        </span>

        <div className="flex flex-col gap-2">
          <h3
            className="display text-[28px] md:text-[32px] leading-[1.1] text-[var(--color-ink)]"
            style={{ fontWeight: 400 }}
          >
            {lead.business_name}
          </h3>
          <p className="text-[14px] text-[var(--color-text-secondary)] leading-relaxed">
            {lead.formatted_address ??
              ([lead.city, lead.state].filter(Boolean).join(", ") ||
                "Address not available")}
          </p>
          {lead.primary_category ? (
            <p className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--color-text-tertiary)]">
              {lead.primary_category}
            </p>
          ) : null}

          <div className="mt-3">
            <Link
              href={`/leads/${lead.id}`}
              className="btn--link inline-flex items-baseline gap-2 text-[14px] text-[var(--color-ember)]"
            >
              <span>Ask anything about this lead</span>
              <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Right — cols 9-12 — contact data */}
      <dl className="md:col-span-4 flex flex-col gap-3 font-mono text-[12.5px]">
        <DataRow label="Owner" value={lead.owner_name ?? "—"} />
        <DataRow
          label="Email"
          value={lead.owner_email ?? "—"}
          highlight={status === "verified" ? "verified" : undefined}
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-[var(--color-text-tertiary)] uppercase tracking-[0.14em] text-[10.5px]">
            Status
          </span>
          <StatusChip status={status} />
        </div>
        <DataRow label="Phone" value={lead.phone ?? "—"} />
        <DataRow label="Domain" value={lead.domain ?? "—"} />
        <DataRow
          label="Google"
          value={
            lead.google_rating !== null
              ? `${lead.google_rating}★ (${lead.google_review_count ?? 0})`
              : "—"
          }
        />
      </dl>
    </article>
  );
}

function DataRow({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: "verified" | undefined;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-[var(--color-rule-soft)] pb-2 last:border-b-0 last:pb-0">
      <span className="text-[var(--color-text-tertiary)] uppercase tracking-[0.14em] text-[10.5px]">
        {label}
      </span>
      <span
        className="truncate text-right text-[var(--color-ink)]"
        title={value}
        data-numeric
        style={
          highlight === "verified"
            ? { color: "var(--color-success)" }
            : undefined
        }
      >
        {value}
      </span>
    </div>
  );
}

function StatusChip({
  status,
}: {
  status: "verified" | "guess" | "failed" | "unknown";
}) {
  if (status === "verified") {
    return (
      <span className="chip chip--verified" aria-label="Email verified">
        <Glyph variant="check" /> Verified
      </span>
    );
  }
  if (status === "guess") {
    return (
      <span className="chip chip--guess" aria-label="Email is a scored guess">
        <Glyph variant="dot" /> Guess
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span className="chip chip--failed" aria-label="Email lookup failed">
        <Glyph variant="cross" /> Failed
      </span>
    );
  }
  return (
    <span className="chip" aria-label="Email status unknown">
      <Glyph variant="dot" /> Unknown
    </span>
  );
}

function Glyph({ variant }: { variant: "check" | "dot" | "cross" }) {
  if (variant === "check") {
    return (
      <svg width="9" height="9" viewBox="0 0 9 9" aria-hidden>
        <path
          d="M1 5l2.4 2L8 1.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="square"
        />
      </svg>
    );
  }
  if (variant === "cross") {
    return (
      <svg width="9" height="9" viewBox="0 0 9 9" aria-hidden>
        <path
          d="M1 1l7 7M8 1l-7 7"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="square"
        />
      </svg>
    );
  }
  return (
    <svg width="9" height="9" viewBox="0 0 9 9" aria-hidden>
      <circle cx="4.5" cy="4.5" r="2" fill="currentColor" />
    </svg>
  );
}
