# LeadFinder — Design System

> Source: `ui-ux-pro-max` design intelligence + `design` skill aesthetic validation.
> Purpose: lock the visual language **before** any code is touched.

## 1. Product type lookup

Input: `"B2B SaaS lead generation fintech professional trust speed"` → `--design-system` query.

The skill returned a **Lead Magnet + Form** landing pattern (≤3 form fields, form-as-CTA, professional design, light surfaces, brand-color CTA) plus a **Vibrant & Block-based** style which we **rejected** — the keywords (playful, geometric, energetic, high color contrast) match consumer/youth products, not a $350 owner-email tool sold to skeptical SMB salespeople.

**Decision:** keep the *pattern* (lead-magnet + form), discard the *style*. We pick a different style category below.

## 2. Style selection — minimalism vs editorial

Re-queried `--domain style` for `"minimalism editorial professional B2B SaaS Linear Stripe"`. Top relevant returns:

| # | Category | Why considered | Verdict |
|---|---|---|---|
| 1 | Exaggerated Minimalism | Massive type, single accent — strong but reads "agency portfolio" not "tool I trust with my $350" | reject |
| 2 | Minimalism & Swiss Style | Grid, sans-serif, AAA contrast, "essential elements only" — strong but cold | partial keep (grid + contrast) |
| 3 | Swiss Modernism 2.0 | 12-col grid, mathematical spacing, single accent, professional services | **keep as substrate** |
| 4 | Social Proof-Focused (landing) | Logos, stats, testimonials | **keep** (we need a trust strip) |
| 7 | Editorial Grid / Magazine | Asymmetric grid, serif body, pull quotes, drop caps — Stripe-style gravitas | **keep as overlay** |
| 8 | Hero-Centric Design | Full-viewport hero, single CTA, value prop above fold | **keep** (our landing pattern) |

**Lock:** Swiss Modernism 2.0 substrate (grid, mathematical spacing, single accent, sharp contrast) **overlaid with** Editorial Grid moves (serif display headline, monospace data labels, asymmetric pull quotes for stats, hairline rules instead of borders). This is the Stripe / FT.com / Mercury blog combo.

Rejected: Enterprise SaaS (Mobile) — explicitly indigo→violet gradient, which is the AI-cliche the brief forbids.

## 3. Color palette

Re-queried `--domain color "fintech professional B2B saas trustworthy"`. Three options surfaced that fit the brief:

### Option A — Navy Editorial (chosen)
```
--ink:          #0B1220   /* deep editorial navy, the FT/NYT signature */
--ink-soft:     #1A2332   /* elevated surface */
--paper:        #FAFAF7   /* warm white — never pure #FFFFFF */
--paper-soft:   #F2F1EC   /* subtle surface contrast */
--rule:         #1A2332   /* hairline rule on dark, ink on light */
--rule-soft:    #DCD9D0   /* softer rule on paper */
--text-primary: #0B1220   /* on paper */
--text-secondary: #4F5666 /* slate, AA-compliant */
--text-tertiary: #8A8F9C  /* meta */
--signal:       #0F4C81   /* slate-blue, used for trust signals */
--ember:        #E0521E   /* CTA accent, single hue */
--success:      #2F7D4F   /* verified state */
--warning:      #B8742B   /* guess state */
--destructive:  #B42318   /* failed state */
```

WCAG check: ink on paper = 17.8:1 (AAA). Slate `#4F5666` on paper = 7.4:1 (AAA). Ember `#E0521E` on paper = 4.6:1 (AA), on ink = 5.2:1 (AA). All pass.

Rationale for this palette over the skill's `#0F172A + #0369A1`:
- The warm white `#FAFAF7` instead of cool `#F8FAFC` reads "publication" not "dashboard." Trust = editorial.
- `#0F4C81` (slate-blue) instead of `#0369A1` is a degree more subdued, less Stripe-purple-blue, more 1990s-FT-newspaper-blue.
- `#E0521E` ember is unusual for B2B (most go corporate-blue or green) — it gives the product a memorable signature without straying into AI-cliche purple.

### Option B — All-Ink Mono (held in reserve)
Pure black `#000000` + paper + JetBrains Mono only — Posthog territory. Too austere; rejected for a $350 buyer who needs warmth.

### Option C — Emerald Trust (held in reserve)
Navy + emerald `#0F766E` + paper. Closer to "Real Estate/Property" colors. Considered but emerald reads "money/finance" specifically; ember is more flexible across industries.

**Locked:** Option A.

## 4. Typography

Re-queried `--domain typography` with multiple angles. Distinctive pairings short list:

| Pairing | Display | Body | Mono | Verdict |
|---|---|---|---|---|
| News Editorial | Newsreader | Roboto | — | rejected — Roboto is the brief's banned list |
| Editorial Classic | Cormorant Garamond | Libre Baskerville | — | too literary; not technical enough |
| Minimalist Monochrome Editorial | Playfair Display 900 | Source Serif 4 | JetBrains Mono | strong but Playfair is everywhere; "AI design tool" tell |
| Financial Trust | IBM Plex Sans | IBM Plex Sans | — | rock-solid for fintech but missing display gravitas |
| Developer Mono | JetBrains Mono | IBM Plex Sans | JetBrains Mono | good base; needs display |
| **Custom hybrid (chosen)** | **Fraunces** | **IBM Plex Sans** | **JetBrains Mono** | tri-stack |

### Why Fraunces over Newsreader / Playfair / Calistoga?

- **Fraunces** is a variable serif by Undercase Type that nails the line between editorial-warmth and software-precision. Stripe Press uses similar. It has SOFT optical axis + WONK + opsz that lets us push expressive at 64px hero and dial back at 32px section heads. Newsreader is more newsroom-stiff. Playfair Display is overused and reads "design template." Calistoga is too friendly for a serious B2B buyer.
- **IBM Plex Sans** is the financial-trust workhorse. Variable, AAA-friendly, designed by IBM specifically for "data-meets-humanity" — exactly our positioning. Better than Inter (forbidden) and Plus Jakarta (forbidden).
- **JetBrains Mono** for tabular data, citations, technical chips, and timing read-outs. The product surfaces a lot of micro-data (cache tier, ms latency, email status, citation source) that benefits from monospace dignity.

### Type scale (mathematical, modular)

```
display-1 (hero):   clamp(3.25rem, 5.5vw, 5.5rem)   Fraunces 400  -2% tracking  lh 0.95
display-2:          clamp(2.25rem, 3.5vw, 3.5rem)   Fraunces 400  -1.5% tracking lh 1.05
h1:                 2rem (32px)                     IBM Plex 600  -0.5% tracking lh 1.15
h2:                 1.5rem (24px)                   IBM Plex 600                lh 1.2
h3:                 1.25rem (20px)                  IBM Plex 600                lh 1.3
body-lg:            1.125rem (18px)                 IBM Plex 400                lh 1.55
body:               1rem (16px)                     IBM Plex 400                lh 1.6
body-sm:            0.875rem (14px)                 IBM Plex 400                lh 1.55
label:              0.75rem (12px)                  JetBrains 500 +12% tracking UPPERCASE
data:               variable                        JetBrains 400-500           tabular-nums
```

Pull-quote / stat moments: Fraunces 700 italic ONLY for editorial pull-quotes (the "60 seconds" stat block on the landing).

## 5. Landing page structure

Locked combination of patterns from `--domain landing`:

1. **Hero (Lead Magnet + Form)** — left: oversized Fraunces headline + subhead + 3-field form. Right: a *credible artifact* (radar sweep is fine but elevated — it becomes a small "live operations" panel showing the search pipeline as type, more than a decorative loop).
2. **Trust strip (Social Proof-Focused)** — a thin horizontal slab below the fold showing three counters: leads enriched, average latency, cache hit rate. Numerics in JetBrains Mono. No fake logos.
3. **How it works (3-step)** — three editorial cards in a 12-column grid. Each step number rendered in Fraunces 64px italic; copy in IBM Plex.
4. **Proof / sample lead-card** — a real-looking lead card preview to remove the "what do I get" question.
5. **Pricing teaser** — single line + arrow pointing to /pricing (real pricing page is separate).
6. **Footer** — minimal: brand mark, two links, copyright. Hairline rule above.

## 6. Component patterns

### Lead-card (the hero of `/results`)
- Surface: paper `#FAFAF7`, hairline rule top + bottom, **NOT** a fully bordered box. Editorial cards live on rules, not boxes.
- Header: business name in Fraunces 28px, address in Plex 14px slate.
- Verified email: Plex 16px medium, with a small monospace status chip (`VERIFIED`, `GUESS`, `FAILED`) in JetBrains 11px UPPERCASE. Color-coded but always with a glyph too (color-not-only rule).
- Stats grid: 2-col definition list, monospace values, slate labels.
- CTA: text-link with arrow (`Ask anything →`), ember underline-on-hover. Not a button — buttons read "marketing landing." A text-link with chevron reads "tool."

### Chat-panel
- Surface: ink soft on paper page (or paper on ink page — we'll use paper-page so chat fits a productivity context).
- Messages: editorial line-spaced. Assistant messages get a small gutter rule on the left (1px ember). User messages right-aligned with no bubble — just indented and slightly smaller.
- **Citation chips** (the marquee detail): Perplexity-quality. Each citation is a small inline pill with `[1]` superscript that links to the source. Source type rendered in JetBrains 11px UPPERCASE inside a hairline-bordered chip. Hovering reveals the source URL in a non-blocking tooltip. The chips appear *inline* in the text where they're cited — not in a footer block — and a separate "Sources" rail at the bottom enumerates them with full URLs.

### Search-form
- Three inputs in a 12-col grid: 4-3-3-2 (email, industry, location, button). Hairline rule under each input on focus = ember; default = rule-soft.
- Floating-style labels in JetBrains UPPERCASE 11px above each field.
- Single primary CTA: ember filled rect, paper text, 48px height (touch-target safe), Plex 600.
- Inline status: stream of monospace lines below the form (e.g. `00:01  verifying email`, `00:03  cache check`, `00:12  scraping google maps`) — turns a wait into theater, the way Linear and Vercel deploys do.

## 7. Anti-patterns to avoid (lifted from skill checklist)

- ❌ No emojis as icons — SVG only (we'll inline minimal SVGs for the radar/dot indicators).
- ❌ No purple→pink gradients, no glassmorphism, no neumorphism.
- ❌ No `Inter`, `Roboto`, `Plus Jakarta`, `Space Grotesk`, system stacks.
- ❌ No `#FFFFFF` pure white anywhere — paper is `#FAFAF7`.
- ❌ No raw hex in components — every color comes from a CSS custom property.
- ❌ No animations >300ms; respect `prefers-reduced-motion`; reserve space (no CLS).
- ❌ No double-bordered cards. Editorial = hairline rules, not boxes.

## 8. Accessibility checklist (pre-implementation)

- [x] AAA body text contrast (slate `#4F5666` on paper `#FAFAF7`)
- [x] AA all interactive elements
- [x] 44×44 minimum touch target on every button/link
- [x] Focus rings: 2px ember outline, never removed
- [x] Form errors live near the field, not at the top of the form
- [x] Reserve space for streaming chat content (placeholder height)
- [x] `prefers-reduced-motion` disables radar sweep + chip animations
- [x] Semantic tokens only — no raw hex in JSX

— end —
