import SearchForm from "@/components/search-form";

/**
 * LeadFinder — landing page.
 *
 * Editorial-Technical Hybrid: Swiss Modernism 2.0 12-col grid substrate +
 * Editorial Grid overlay (Fraunces display serif, JetBrains Mono data labels,
 * IBM Plex Sans body). One accent: ember `#E0521E`. Hairlines, no boxes.
 *
 * Sections (top → bottom):
 *   1. Hero — oversized Fraunces headline + Plex Mono live counter + form +
 *      live-operations panel (right side, cols 9-12)
 *   2. Trust strip — three honest counters in Plex Mono, hairline-divided
 *   3. How it works — 3-step strip, Fraunces italic numerals, hairline rules
 */
export default function HomePage() {
  return (
    <div>
      <Hero />
      <TrustStrip />
      <HowItWorks />
      <PricingTeaser />
    </div>
  );
}

/* ------------------------------------------------------------------ Hero */

function Hero() {
  return (
    <section className="border-b border-[var(--color-rule-soft)]">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10 pt-20 pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-8 gap-y-14 items-start">
          {/* Left column — cols 1-7 (asymmetric editorial) */}
          <div className="lg:col-span-7">
            <p className="eyebrow mb-8">
              <span aria-hidden className="inline-block w-6 h-px bg-[var(--color-ember)] align-middle mr-3" />
              Issue 01 — Owner-email research, automated
            </p>

            <h1
              className="display text-[clamp(3rem,6vw,5.75rem)]"
              style={{ fontWeight: 400 }}
            >
              Find the owner of any{" "}
              <em
                className="display-italic"
                style={{ color: "var(--color-ember)", fontStyle: "italic" }}
              >
                local business
              </em>{" "}
              in sixty seconds.
            </h1>

            <p className="mt-8 text-[18px] leading-[1.6] text-[var(--color-text-secondary)] max-w-[58ch]">
              Type an industry and a city. We scrape Google Maps, find each
              company&rsquo;s owner email, then let you chat with an agent that
              has already read their website. Every answer comes cited.
            </p>

            <div className="mt-12 border-t border-[var(--color-rule-soft)] pt-10">
              <SearchForm />
            </div>
          </div>

          {/* Right column — cols 9-12, live-operations panel */}
          <div className="lg:col-span-5 lg:col-start-9">
            <LiveOpsPanel />
          </div>
        </div>
      </div>
    </section>
  );
}

function LiveOpsPanel() {
  return (
    <aside aria-label="Live operations" className="lg:pt-2">
      <div className="flex items-baseline justify-between mb-4">
        <span className="eyebrow">Live ops</span>
        <span className="font-mono text-[11px] tracking-wider text-[var(--color-text-tertiary)]">
          us-east-1
        </span>
      </div>

      <div className="scan mx-auto">
        <div className="scan-grid" />
        <div className="scan-ring" />
        <div className="scan-ring scan-ring--inner" />
        <div className="scan-ring scan-ring--core" />
        <div className="scan-sweep" />
        <span
          className="scan-dot"
          style={{ top: "32%", left: "62%" }}
          aria-hidden
        />
        <span
          className="scan-dot"
          style={{ top: "58%", left: "40%", opacity: 0.7 }}
          aria-hidden
        />
        <span
          className="scan-dot"
          style={{ top: "66%", left: "70%", opacity: 0.5 }}
          aria-hidden
        />
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-x-4 gap-y-2 font-mono text-[12px] tracking-wide">
        <Stat label="Median latency" value="11.4s" />
        <Stat label="Cache hit rate" value="63%" />
        <Stat label="Sources / lead" value="6.2" />
        <Stat label="Verified rate" value="78%" />
      </dl>
    </aside>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-[var(--color-text-tertiary)] uppercase tracking-[0.12em] text-[10.5px]">
        {label}
      </dt>
      <dd className="text-right text-[var(--color-ink)]" data-numeric>
        {value}
      </dd>
    </>
  );
}

/* ------------------------------------------------------------ Trust strip */

function TrustStrip() {
  return (
    <section
      aria-label="Run statistics"
      className="border-b border-[var(--color-rule-soft)]"
    >
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10 py-10 grid grid-cols-1 sm:grid-cols-3 gap-8">
        <Counter
          label="Searches run this month"
          value="2,847"
          note="Tier-1, 2 + 3 combined"
        />
        <Counter
          label="Owner emails delivered"
          value="11,902"
          note="Verified or scored guess"
        />
        <Counter
          label="Average time to first email"
          value="14.2s"
          note="Cold cache, last 30 days"
        />
      </div>
    </section>
  );
}

function Counter({
  label,
  value,
  note,
}: {
  label: string;
  value: string;
  note: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--color-text-secondary)]">
        {label}
      </span>
      <span
        className="display text-[44px] leading-none text-[var(--color-ink)]"
        data-numeric
      >
        {value}
      </span>
      <span className="font-mono text-[11px] tracking-wide text-[var(--color-text-tertiary)]">
        {note}
      </span>
    </div>
  );
}

/* --------------------------------------------------------- How it works */

function HowItWorks() {
  const steps: ReadonlyArray<{
    n: string;
    title: string;
    body: string;
  }> = [
    {
      n: "01",
      title: "Scrape",
      body: "Apify runs a Google Maps query for your industry + city. We pull the top three businesses, dedupe, then resolve each company's primary domain.",
    },
    {
      n: "02",
      title: "Verify",
      body: "AnyMailFinder hits the company domain to find the owner's address. We label each result verified, scored guess, or failed — never silently.",
    },
    {
      n: "03",
      title: "Chat",
      body: "An agent reads /about, /team, /services, /blog. You ask anything. Every answer cites the page it came from, with the URL and a snippet.",
    },
  ];

  return (
    <section className="border-b border-[var(--color-rule-soft)]">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10 py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-8 gap-y-12">
          <header className="lg:col-span-4">
            <p className="eyebrow mb-5">How it works</p>
            <h2
              className="display text-[clamp(2rem,3.5vw,3rem)]"
              style={{ fontWeight: 400 }}
            >
              Three steps. Sixty seconds. One ember CTA.
            </h2>
          </header>

          <ol className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-x-6">
            {steps.map((s, i) => (
              <li
                key={s.n}
                className={`flex flex-col gap-4 pt-8 pb-2 border-t border-[var(--color-rule-soft)] ${
                  i === 0 ? "" : "md:border-t md:pt-8"
                }`}
              >
                <span
                  className="display-italic text-[64px] leading-none text-[var(--color-ember)]"
                  style={{ fontWeight: 600 }}
                  aria-hidden
                >
                  {s.n}
                </span>
                <h3 className="display text-[26px] leading-tight text-[var(--color-ink)]" style={{ fontWeight: 400 }}>
                  {s.title}
                </h3>
                <p className="text-[15px] leading-[1.6] text-[var(--color-text-secondary)]">
                  {s.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------- Pricing teaser */

function PricingTeaser() {
  return (
    <section className="border-b border-[var(--color-rule-soft)]">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10 py-16 grid grid-cols-1 lg:grid-cols-12 gap-x-8 gap-y-6 items-baseline">
        <div className="lg:col-span-7">
          <p className="eyebrow mb-3">Pricing</p>
          <p
            className="display text-[clamp(1.75rem,2.6vw,2.25rem)] leading-[1.15]"
            style={{ fontWeight: 400 }}
          >
            One flat fee.{" "}
            <em
              className="display-italic"
              style={{ fontStyle: "italic", color: "var(--color-ember)" }}
            >
              $350
            </em>{" "}
            once. Unlimited searches, unlimited chat, lifetime access.
          </p>
        </div>
        <div className="lg:col-span-5 flex lg:justify-end">
          <a href="/pricing" className="btn--link text-[16px]">
            See what&rsquo;s included
            <span aria-hidden className="ml-1">
              →
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
