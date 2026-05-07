import Link from "next/link";

/**
 * Editorial footer.
 *
 * Hairline top rule, no box. Three columns: Product / Resources / Legal.
 * All-caps mono labels, slim Plex Sans link list, tabular mono baseline row.
 * One ember accent: the "Built by Tedca AI Agency" line.
 */
export default function Footer() {
  return (
    <footer className="border-t border-[var(--color-rule-soft)] mt-32">
      <div className="max-w-[1200px] mx-auto px-6 lg:px-10 py-14 grid grid-cols-2 md:grid-cols-12 gap-8 text-[14px]">
        {/* Brand block — cols 1-4 */}
        <div className="col-span-2 md:col-span-4">
          <span className="flex items-baseline gap-2">
            <span
              className="display text-[24px] leading-none"
              style={{ fontWeight: 500 }}
            >
              LeadFinder
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--color-ember)] translate-y-[-2px]">
              Beta
            </span>
          </span>
          <p className="mt-4 text-[var(--color-text-secondary)] leading-[1.6] max-w-[42ch]">
            Three verified owner emails in under sixty seconds. Built for
            salespeople who measure their day in replies.
          </p>
        </div>

        {/* Product — cols 5-7 */}
        <FooterColumn label="Product">
          <FooterLink href="/">Demo</FooterLink>
          <FooterLink href="/pricing">Pricing</FooterLink>
          <FooterLink href="/#how-it-works">How it works</FooterLink>
        </FooterColumn>

        {/* Resources — cols 8-10 */}
        <FooterColumn label="Resources">
          <FooterLink href="https://github.com/trdteddarwin-eng/lead-finder" external>
            GitHub
          </FooterLink>
          <FooterLink
            href="https://github.com/trdteddarwin-eng/lead-finder#readme"
            external
          >
            Documentation
          </FooterLink>
          <FooterLink
            href="https://github.com/trdteddarwin-eng/lead-finder/issues"
            external
          >
            Report an issue
          </FooterLink>
        </FooterColumn>

        {/* Legal — cols 11-12 */}
        <FooterColumn label="Legal">
          <FooterLink href="/pricing#refunds">Refunds</FooterLink>
          <FooterLink
            href="https://github.com/trdteddarwin-eng/lead-finder/blob/main/LICENSE"
            external
          >
            MIT License
          </FooterLink>
        </FooterColumn>
      </div>

      <div className="border-t border-[var(--color-rule-soft)]">
        <div className="max-w-[1200px] mx-auto px-6 lg:px-10 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--color-text-tertiary)]">
          <span>© 2026 LeadFinder · MIT</span>
          <a
            href="https://tedca.org"
            target="_blank"
            rel="noreferrer"
            className="text-[var(--color-ember)] hover:text-[var(--color-ember-strong)] transition-colors"
          >
            Built by Tedca AI Agency →
          </a>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="md:col-span-3 lg:col-span-3 col-span-1">
      <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--color-text-secondary)] mb-4">
        {label}
      </p>
      <ul className="flex flex-col gap-2 text-[var(--color-text-secondary)]">
        {children}
      </ul>
    </div>
  );
}

function FooterLink({
  href,
  children,
  external,
}: {
  href: string;
  children: React.ReactNode;
  external?: boolean;
}) {
  if (external) {
    return (
      <li>
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="hover:text-[var(--color-ink)] transition-colors"
        >
          {children}
        </a>
      </li>
    );
  }
  return (
    <li>
      <Link href={href} className="hover:text-[var(--color-ink)] transition-colors">
        {children}
      </Link>
    </li>
  );
}
