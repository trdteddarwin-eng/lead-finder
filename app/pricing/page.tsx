import Link from "next/link";

import { publicEnv } from "@/lib/env";

export default function PricingPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-[var(--color-border)]">
        <div className="max-w-6xl mx-auto px-6 py-5 flex justify-between">
          <Link href="/" className="font-semibold">
            LeadFinder
          </Link>
          <Link
            href="/"
            className="text-sm text-[var(--color-muted)] hover:text-[var(--color-fg)]"
          >
            Back to demo
          </Link>
        </div>
      </header>
      <main className="flex-1 max-w-3xl mx-auto px-6 py-16">
        <h1 className="text-3xl md:text-4xl font-semibold">Pricing</h1>
        <p className="mt-3 text-[var(--color-muted)]">
          One flat fee. Unlimited searches. Unlimited chat.
        </p>

        <div className="mt-10 bg-[var(--color-card)] border border-[var(--color-border)] rounded-2xl p-8">
          <div className="flex items-baseline gap-2">
            <span className="text-5xl font-semibold">$350</span>
            <span className="text-[var(--color-muted)]">/ one-time</span>
          </div>
          <ul className="mt-6 space-y-2 text-sm">
            <li>- Unlimited searches across any US industry + city</li>
            <li>- Unlimited chat per lead</li>
            <li>- 90-day cache means repeat searches are instant + free</li>
            <li>- Owner-email enrichment via AnyMailFinder included</li>
            <li>- Lifetime access</li>
          </ul>
          <a
            href={publicEnv.STRIPE_PAYMENT_LINK}
            className="mt-8 inline-block px-6 py-3 rounded-lg bg-[var(--color-accent)] text-black font-medium"
          >
            Buy now
          </a>
        </div>
      </main>
    </div>
  );
}
