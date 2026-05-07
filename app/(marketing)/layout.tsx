import Link from "next/link";

export default function MarketingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-[var(--color-border)]">
        <div className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
          <Link href="/" className="font-semibold tracking-tight">
            LeadFinder
            <span className="ml-2 text-xs uppercase text-[var(--color-accent)]">
              beta
            </span>
          </Link>
          <nav className="flex items-center gap-6 text-sm text-[var(--color-muted)]">
            <Link href="/pricing" className="hover:text-[var(--color-fg)]">
              Pricing
            </Link>
            <a
              href="https://github.com/trdteddarwin-eng/lead-finder"
              className="hover:text-[var(--color-fg)]"
              target="_blank"
              rel="noreferrer"
            >
              GitHub
            </a>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-[var(--color-border)] text-sm text-[var(--color-muted)]">
        <div className="max-w-6xl mx-auto px-6 py-6 flex justify-between">
          <span>(c) 2026 LeadFinder. MIT licensed.</span>
          <span>Built with Next.js 15, Supabase, Anthropic.</span>
        </div>
      </footer>
    </div>
  );
}
