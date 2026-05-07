# LeadFinder — Aesthetic Direction

## The commitment

**Editorial-Technical Hybrid.** Stripe / Financial Times inflected, with Linear-grade
typographic precision on the data layer. Light surface (warm paper, not pure white)
is the canvas; deep editorial ink is the type; a single ember accent owns every
primary action.

Not editorial-minimal alone (too soft for a tool you pay $350 for).
Not technical-precise alone (too cold for a stranger's first impression).
The hybrid lets the *headline* feel like a Stripe Press cover — gravitas, intent —
while every datum (latency, cache tier, citation index, email status) is rendered
in monospace with the same care a trading terminal gives a price tick.

## Why this fits "trust + speed + B2B owner-email tool"

**Trust** is what the buyer is buying. They have $350 and a problem: *is this
real?* Editorial typography is the oldest trust signal in print. A Fraunces serif
headline next to monospace data signals "this team treats your time like a
journalist treats sources" — careful, cited, verifiable. Mercury banking, Stripe
Press, FT.com, Bloomberg Terminal, Atlas Obscura, Pitchfork — every product that
needs you to trust its numbers leans editorial.

**Speed** is the second promise: 60 seconds to an owner email. Editorial-only
would feel slow. So we counter the serif gravitas with monospace velocity:
streaming logs that tick during the search, tabular numerics, citation chips with
crisp index numbers. Linear's secret is that it makes you *feel* fast even when
the database is slow — same trick.

**B2B owner-email tool** specifically means: this isn't a consumer app, the buyer
is a salesperson or founder running cold outbound. They've seen 50 lead-gen
landing pages. The differentiation isn't "more features" — it's *taste*. An
editorial-technical aesthetic stands out in a category drowning in indigo-violet
gradients and emoji-stuffed pricing tables.

## What this direction explicitly is not

- **Not** Linear-pure. Linear works because it's a tool the user lives in 8 hours
  a day. We have 60 seconds to convince a stranger.
- **Not** Mercury-pure. Mercury is for a banking customer who's *already* trusting
  the company with money. We're earning trust from cold.
- **Not** Posthog-pure. Brutalist works for developer products where rough-edges
  signal authenticity. Our buyer is a salesperson; rough edges signal "unfinished."
- **Not** Stripe-pure either. Stripe.com is gloss-perfect; we're a $350 micro-SaaS,
  so we lean a notch more *editorial-reportage* (FT) than *consumer-perfection*
  (Stripe).

## The execution rules

1. **One direction, one accent.** Ember `#E0521E` is the only hue that earns the
   right to call attention. Every other color is a neutral: ink, paper, slate,
   rule. If a UI element needs color to be useful, that's a sign the hierarchy is
   wrong — fix the hierarchy first.

2. **Hairline over box.** Cards do not have full borders. They live on hairline
   rules (top + bottom, or none at all) the way magazine articles live between
   horizontal rules. Boxes around content read "ad slot"; rules read "page."

3. **Type, not chrome, carries hierarchy.** Headings are Fraunces. Body is Plex.
   Data is JetBrains Mono. A single section can have all three and still feel
   coherent because each typeface has a clear job.

4. **Numbers are first-class.** Every numeric in the product (cache hit rate,
   latency, lead count, rank, citation index) is JetBrains tabular-nums. This is
   the single biggest visual tell that separates "real product engineer" output
   from "AI-rendered slop."

5. **Asymmetry on landing, symmetry on app.** Landing is editorial — pull-quotes,
   uneven columns, large-then-small type. App pages (`/results`, `/leads/[id]`)
   are tighter, more grid-disciplined — work surfaces, not magazine pages.

6. **Animation is functional, not decorative.** The streaming search log on
   submit, the citation-chip enter on stream, the pulse on the radar — all
   *communicate the system state*. No parallax, no cursor trails, no scroll
   hijacking. Respects `prefers-reduced-motion` always.

7. **Reserve space for async content.** The results card grid renders skeleton
   placeholders at the exact final height to prevent CLS. The chat panel reserves
   the citation rail height before tokens arrive.

## What "shipped by a senior product engineer" means here

A senior engineer would obsess over three details that AI-generated UI usually
botches:

1. **Tabular numerics.** They'd use `font-feature-settings: 'tnum'` and pick
   JetBrains Mono specifically because lining figures keep columns from wiggling.
2. **Optical alignment.** Hero headlines use slightly tightened tracking; small
   labels use slightly opened tracking. Not a uniform `tracking-tight`.
3. **One CTA per screen.** Landing has *one* primary action (the search form).
   Results has *one* primary action per card (chat). Pricing has *one* button.
   Generic AI output stuffs three CTAs into every section.

That's the bar.
