import Link from "next/link";

import Footer from "@/components/footer";

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh flex flex-col bg-[var(--color-paper)]">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}

export function SiteHeader() {
  return (
    <header className="border-b border-[var(--color-rule-soft)]">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between">
        <Link
          href="/"
          aria-label="LeadFinder — home"
          className="flex items-center gap-2"
        >
          <Wordmark />
        </Link>
        <nav className="flex items-center gap-7 text-[14px]">
          <Link
            href="/pricing"
            className="text-[var(--color-text-secondary)] hover:text-[var(--color-ink)] transition-colors"
          >
            Pricing
          </Link>
          <a
            href="https://github.com/trdteddarwin-eng/lead-finder"
            className="text-[var(--color-text-secondary)] hover:text-[var(--color-ink)] transition-colors"
            target="_blank"
            rel="noreferrer"
          >
            Source
          </a>
          <Link href="/pricing" className="btn btn--primary !h-9 !px-4 !text-[13px]">
            Get access
          </Link>
        </nav>
      </div>
    </header>
  );
}

function Wordmark() {
  return (
    <span className="flex items-baseline gap-2">
      <span
        className="display text-[22px] leading-none"
        style={{ fontWeight: 500 }}
      >
        LeadFinder
      </span>
      <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--color-ember)] translate-y-[-2px]">
        Beta
      </span>
    </span>
  );
}
