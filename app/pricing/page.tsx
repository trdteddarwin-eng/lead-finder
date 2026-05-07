import Link from "next/link";

import { publicEnv } from "@/lib/env";

/**
 * Pricing — single editorial card on a wide canvas.
 *
 * Hairlines above and below the price; oversized Fraunces `$350`; Plex Mono
 * "one-time" label below. One ember CTA. List of inclusions with mono
 * checkmarks. No card box.
 */
export default function PricingPage() {
  const includes: ReadonlyArray<string> = [
    "Unlimited searches across any US industry + city",
    "Unlimited chat per lead — every answer cited",
    "90-day cache; repeat searches are instant + free",
    "Owner-email enrichment via AnyMailFinder",
    "Lifetime access — pay once, no subscription",
    "Email support, replies within one business day",
  ];

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--color-paper)]">
      <PricingHeader />

      <main className="flex-1">
        <section className="border-b border-[var(--color-rule-soft)]">
          <div className="max-w-[1200px] mx-auto px-6 lg:px-10 pt-20 pb-10 grid grid-cols-1 lg:grid-cols-12 gap-x-8 gap-y-8">
            <div className="lg:col-span-7">
              <p className="eyebrow mb-5">Pricing · One plan, one fee</p>
              <h1
                className="display text-[clamp(2.5rem,5vw,4.25rem)] leading-[1.05]"
                style={{ fontWeight: 400 }}
              >
                Pay once.{" "}
                <em
                  className="display-italic"
                  style={{ fontStyle: "italic", color: "var(--color-ember)" }}
                >
                  Use it forever.
                </em>
              </h1>
              <p className="mt-6 text-[18px] leading-[1.6] text-[var(--color-text-secondary)] max-w-[58ch]">
                One flat price gets you the whole product. No seats, no usage
                tiers, no upsell. Built for solo operators and small teams who
                pick a tool, integrate it, and move on.
              </p>
            </div>
          </div>
        </section>

        {/* Price block — hairlines top + bottom, oversized type */}
        <section className="border-b border-[var(--color-rule-soft)]">
          <div className="max-w-[1200px] mx-auto px-6 lg:px-10 py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-8 gap-y-12 items-end">
              <div className="lg:col-span-7">
                <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[var(--color-text-secondary)] mb-3">
                  Price
                </p>
                <div className="flex items-baseline gap-4">
                  <span
                    className="display text-[clamp(5rem,12vw,11rem)] leading-[0.85] text-[var(--color-ink)]"
                    style={{ fontWeight: 400 }}
                    data-numeric
                  >
                    $350
                  </span>
                  <span className="font-mono text-[12px] uppercase tracking-[0.16em] text-[var(--color-text-secondary)]">
                    USD · one-time
                  </span>
                </div>
                <div className="mt-10">
                  <a
                    href={publicEnv.STRIPE_PAYMENT_LINK}
                    className="btn btn--primary"
                  >
                    Buy LeadFinder
                    <Arrow />
                  </a>
                  <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--color-text-tertiary)]">
                    Stripe Checkout · 14-day refund window
                  </p>
                </div>
              </div>

              <div className="lg:col-span-5">
                <p className="eyebrow mb-5">What&rsquo;s included</p>
                <ul className="flex flex-col gap-3">
                  {includes.map((item) => (
                    <li key={item} className="flex items-baseline gap-3 text-[15px] leading-[1.55] text-[var(--color-ink)]">
                      <Check />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Honest disclosures strip */}
        <section className="border-b border-[var(--color-rule-soft)]">
          <div className="max-w-[1200px] mx-auto px-6 lg:px-10 py-12 grid grid-cols-1 md:grid-cols-3 gap-x-8 gap-y-6">
            <Disclosure
              label="Refunds"
              body="Email inside 14 days. We refund without questions if the product didn't deliver what we said it would."
            />
            <Disclosure
              label="Hosting"
              body="Self-host the open-source repo, or use the hosted instance — same price, your choice."
            />
            <Disclosure
              label="Support"
              body="Direct email reply, usually within one business day. No chatbot, no ticket queue."
            />
          </div>
        </section>
      </main>
    </div>
  );
}

function PricingHeader() {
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
          ← Back to demo
        </Link>
      </div>
    </header>
  );
}

function Disclosure({ label, body }: { label: string; body: string }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--color-text-secondary)]">
        {label}
      </p>
      <p className="text-[14px] leading-[1.55] text-[var(--color-text-secondary)]">
        {body}
      </p>
    </div>
  );
}

function Check() {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 11 11"
      fill="none"
      aria-hidden
      className="translate-y-[2px] flex-none text-[var(--color-ember)]"
    >
      <path
        d="M1 6l3 3 6-7"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="square"
      />
    </svg>
  );
}

function Arrow() {
  return (
    <svg width="14" height="10" viewBox="0 0 14 10" fill="none" aria-hidden>
      <path
        d="M1 5h12m0 0L9 1m4 4L9 9"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="square"
      />
    </svg>
  );
}
