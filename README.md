# LeadFinder

> Find the owner of any local business in 60 seconds. Then chat with an AI
> that has already read their website. Every claim cited.

[![CI](https://github.com/trdteddarwin-eng/lead-finder/actions/workflows/ci.yml/badge.svg)](https://github.com/trdteddarwin-eng/lead-finder/actions/workflows/ci.yml)
[![evals](https://github.com/trdteddarwin-eng/lead-finder/actions/workflows/evals.yml/badge.svg)](https://github.com/trdteddarwin-eng/lead-finder/actions/workflows/evals.yml)
[![Node](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)](./package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

A production micro-SaaS built with Next.js 15, Supabase + pgvector, Anthropic
Claude, and a custom 3-tier cache that makes most searches feel instant.

**Live demo:** [tedca.org/demo](https://tedca.org/demo)

---

## What it is

Type an industry and a city. We scrape Google Maps for the top businesses,
resolve each company's domain, run an SMTP probe via AnyMailFinder, and
return three verified owner emails. Then click into any lead and chat with
an AI that has already crawled `/about`, `/team`, `/services`, and `/blog`
from that company's website. Every answer is cited with a clickable chip
back to the page it came from.

The system has one anchor decision — **a three-tier cache that turns the
second user's search into the first user's discount**. Day-one searches
take 30-50 seconds and cost ~$0.47 in third-party calls. Day-two searches
for the same query take under 200 ms and cost a single SELECT.

---

## Architecture

```mermaid
flowchart TD
    U[User: industry + city] --> G[/api/gate<br/>Upstash sliding window/]
    G --> S[/api/search/]
    S --> T1{Tier 1<br/>same query<br/>< 90 days?}
    T1 -->|hit| R[search_leads junction<br/>reuse same lead set]
    T1 -->|miss| T2{Tier 2<br/>fresh leads<br/>matching cat + city?}
    T2 -->|hit| R
    T2 -->|miss| T3[Tier 3 cold scrape<br/>Apify Google Maps<br/>+ AnyMailFinder]
    T3 --> R
    R --> UI[Results page<br/>3 lead cards]
    UI --> C[/Lead detail/]
    C --> A[/api/chat/leadId<br/>SSE stream/]
    A --> RAG[Vector search<br/>lead_documents]
    RAG -->|sparse| F[website-fetcher<br/>readability]
    F --> E[chunker -> embedder -> insert]
    E --> RAG
    RAG --> CL[Claude Sonnet 4.5<br/>strict system prompt]
    CL --> UI2[Streamed answer<br/>with citations]
```

The 3-tier cache is the killer feature. Most queries the user runs in
day-2 hit Tier 1 in under 200 ms. New industries in cities we already
cover hit Tier 2 in under 2 s. Only genuinely new combinations pay for
an Apify run.

A deeper system walkthrough lives in [`ARCHITECTURE.md`](./ARCHITECTURE.md).

---

## Features

- **Three-tier cache** — query hit (< 200 ms) → corpus hit (< 2 s) → cold
  Apify + AnyMailFinder scrape (30-50 s).
- **Agentic RAG** — `@mozilla/readability` + `jsdom` + `dompurify` extract
  clean text from each lead's website, chunked and embedded with
  `text-embedding-3-small`, retrieved against the chat question, answered
  by Claude Sonnet 4.5 with strict cite-or-refuse instructions.
- **Streaming chat with inline citations** — Server-Sent Events; tokens stream
  as Claude generates them, citation chips render in front of the answer
  before the first word.
- **Magic-link auth** via `@supabase/ssr` — no passwords, no breach surface.
  Middleware-gated `/dashboard/**`. Per-user `searches` and `saved_leads`
  with RLS.
- **Upstash sliding-window rate limit** — 1 demo per email per day,
  3 demos per IP per day. Sliding-window for fairness over burst.
- **`Result<T, E>` everywhere** via `neverthrow` plus an `apiErr`
  discriminated union. No try/catch sprawl; failure paths are explicit
  values.
- **Pino structured logging** with `requestId` threaded through every
  layer (route handler → service → integration).
- **Single-source env validator** in `src/lib/env.ts` (Zod). Boots loud
  on a missing key rather than crashing 200 ms into a request.
- **20-case promptfoo eval suite** — citation format, no-hallucination,
  tool-use sparse, robots-blocked, multi-language, contradictory chunks,
  tone, off-topic refusal. Runs in CI when the agent or eval cases change.
- **16 Vitest unit tests** for normalization, chunking, and the Result
  helpers.
- **TypeScript strict** plus `noUncheckedIndexedAccess` and
  `exactOptionalPropertyTypes` — the two tsconfig flags that catch the
  most real bugs.

---

## Tech stack

- **Next.js** 15.5 (App Router) + **React** 19 + **TypeScript** 5.7
- **Tailwind CSS** 4 beta (`@tailwindcss/postcss`)
- **Supabase** + **pgvector** — `vector` extension, HNSW index on
  embeddings, `match_lead_documents` SQL function, row-level security
- **`@anthropic-ai/sdk`** 0.40 (Claude Sonnet 4.5, streaming)
- **`openai`** 4.76 — embeddings only (`text-embedding-3-small`)
- **`@upstash/redis`** + **`@upstash/ratelimit`** — sliding-window rate
  limit
- **`neverthrow`** 8 — `Result<T, E>` for predictable failures
- **`zod`** 3 — env + payload validation
- **`pino`** 9 — structured JSON logs
- **`@mozilla/readability`** + **`jsdom`** + **`dompurify`** — website
  extraction + sanitisation
- **`nanoid`** — request IDs
- **`promptfoo`** — agent eval harness
- **`vitest`** — unit tests
- **GitHub Actions** — CI (lint + typecheck + test) + evals workflow

---

## Quick start

```bash
git clone https://github.com/trdteddarwin-eng/lead-finder.git
cd lead-finder
pnpm install
cp .env.example .env.local
# Fill in real values (10 keys — see Env vars table below)

# Apply the database migrations in Supabase (SQL editor or psql)
# 1) supabase/migrations/20260507000001_init.sql
# 2) supabase/migrations/20260508000001_auth_and_user_data.sql

pnpm dev      # → http://localhost:3000
```

### pnpm commands

| Command | What it does |
|---|---|
| `pnpm dev` | Local Next.js dev server, port 3000 |
| `pnpm build` | Production build |
| `pnpm start` | Run the production build |
| `pnpm lint` | ESLint (Next core-web-vitals config) |
| `pnpm typecheck` | `tsc --noEmit` with strict + `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes` |
| `pnpm test` | Vitest unit suite |
| `pnpm evals` | promptfoo eval harness against the chat agent (needs `ANTHROPIC_API_KEY`) |

---

## Environment variables

| Key | Purpose | Where to get it |
|---|---|---|
| `SUPABASE_URL` | Project base URL | Supabase Dashboard → Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side write key (bypasses RLS) | Supabase Dashboard → Settings → API (service_role secret) |
| `NEXT_PUBLIC_SUPABASE_URL` | Same value, browser-side | Same |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public anon key for `@supabase/ssr` | Supabase Dashboard → Settings → API (anon public) |
| `UPSTASH_REDIS_REST_URL` | Redis URL for sliding-window rate-limit | Upstash Console → your DB → REST API |
| `UPSTASH_REDIS_REST_TOKEN` | Redis token | Upstash Console → your DB → REST API |
| `APIFY_API_TOKEN` | Apify API token (`compass~crawler-google-places` actor) | Apify Console → Account → Integrations |
| `ANYMAILFINDER_API_KEY` | Owner-email enrichment | AnyMailFinder app → Account → API |
| `ANTHROPIC_API_KEY` | Claude (chat agent + evals) | Anthropic Console → Settings → Keys |
| `OPENAI_API_KEY` | Embeddings only (`text-embedding-3-small`) | OpenAI Platform → API keys |
| `NEXT_PUBLIC_STRIPE_PAYMENT_LINK` | URL of your existing $350 Stripe Payment Link | Stripe Dashboard → Payment Links |
| `NEXT_PUBLIC_APP_URL` | Public URL of the deployment (used for OG/SEO + auth callbacks) | Your Vercel domain |
| `LOG_LEVEL` | pino log level (default `info`) | n/a |

---

## How the cache layers work

Every search runs the same three-stage sieve. The math: ~95% of day-two
requests against a previously-searched query hit Tier 1; new industries in
known cities hit Tier 2; only genuinely cold combinations pay Tier 3.

### Tier 1 — Query cache hit

Look up the most recent row in `searches` where
`(industry_normalized, location_normalized)` matches and `created_at >= now() - 90 days`.
If we have it AND that search returned `>= SEARCH_TARGET_LEADS` joined leads,
return the same lead set. Cost: 1 SELECT. Latency: < 200 ms.

### Tier 2 — Corpus hit

We've never seen the exact query string before, but we've already scraped
businesses in this category + city for someone else. Look in `leads`
directly for fresh rows (`last_scraped_at` within 90 d) that match
`primary_category` ILIKE and `formatted_address` ILIKE for the location
tokens, and have an enriched `owner_email`. If we find `>= target`, stitch a
result. Cost: 1 SELECT. Latency: < 2 s.

### Tier 3 — Cold scrape

Run the Apify Google Maps actor for `<industry> in <location>`, upsert each
place into `leads` (deduping by `google_place_id`), then loop through the
results calling AnyMailFinder until we have `SEARCH_TARGET_LEADS` enriched
owner emails (max `SEARCH_MAX_AMF_CALLS` attempts). Cost: ~$0.07 Apify +
up to 8 × $0.05 AMF = ~$0.47/search worst case. Latency: 30-50 s.

Every search writes one row to `searches` and N rows to `search_leads`, so
future Tier 1 hits know exactly which leads to return at which rank.

---

## API contract

### POST `/api/verify-email`

DNS MX lookup pre-check before the gate.

```json
// Request
{ "email": "you@example.com" }

// Response
{ "ok": true, "data": { "valid": true, "reason": "MX records found" }, "requestId": "..." }
```

### POST `/api/gate`

Sliding-window rate-limit check (Upstash):

- 1 demo per email per day
- 3 demos per IP per day

```json
// Request
{ "email": "you@example.com" }

// Response
{ "ok": true, "data": { "allowed": true, "remaining": 0 }, "requestId": "..." }
// or
{ "ok": true, "data": { "allowed": false, "reason": "email_already_used" }, "requestId": "..." }
```

### POST `/api/search`

The 3-tier cache flow.

```json
// Request
{ "email": "you@example.com", "industry": "roofing", "location": "Austin, TX" }

// Response
{
  "ok": true,
  "data": {
    "search_id": "uuid",
    "leads": [ { "id": "uuid", "business_name": "...", "owner_email": "...", "owner_email_status": "verified", "..." : "..." } ],
    "cache_tier": 3,
    "cache_partial_count": 0,
    "total_scraped": 10,
    "duration_ms": 32145
  },
  "requestId": "..."
}
```

### POST `/api/enrich/[leadId]`

Idempotent. Triggers website fetch + chunk + embed for one lead.
Skips if `last_enriched_at < 30 days` unless `?force=1` is passed.

```json
// Response
{ "ok": true, "data": { "skipped": false, "pagesFetched": 4, "chunksWritten": 23 }, "requestId": "..." }
```

### POST `/api/chat/[leadId]`

Server-Sent Events stream over Claude.

```json
// Request
{ "session_id": "optional-uuid", "question": "What services do they offer?" }
```

Response is `text/event-stream`. Events emitted:

| event | data |
|---|---|
| `session` | `{ session_id }` (always first) |
| `citations` | `ChatCitation[]` (after retrieval, before tokens) |
| `token` | `string` (text delta) |
| `done` | `{ promptVersion }` |
| `error` | `{ message }` |

---

## Engineering notes

These are the non-obvious choices, with the reason for each. They're the
parts a senior reviewer should be able to point at and say "yeah, that's
the right call."

**The three-tier cache is the entire business model.** Day-one searches
cost ~$0.47 in Apify + AnyMailFinder. Day-two-and-after searches that hit
Tier 1 or Tier 2 cost a single SELECT. A flat-rate $350 lifetime price
only pencils out because the marginal cost of a returning user trends to
zero. The schema reflects this: `searches` is the audit log,
`search_leads` is the junction that makes Tier 1 free, `leads` is the
shared corpus that makes Tier 2 cheap. Drop any one of these and the
pricing model breaks.

**Agentic RAG, not vanilla RAG.** A vanilla RAG retrieves chunks for the
user's question, hands them to the model, and ships the answer. Here the
chat agent's job is narrower — answer the salesperson's question
*using only the chunks*, *cite every claim*, *refuse if the chunks don't
answer*. The system prompt in `evals/agent-prompt.txt` is explicit, and
20 promptfoo cases verify it stays that way under change. The benefit:
hallucinations are catchable in eval before they ship.

**`Result<T, E>` via `neverthrow`, not try/catch sprawl.** Every service
function returns `Result<Success, ApiError>`. The `ApiError` is a
discriminated union with explicit codes (`rate_limited`, `validation_error`,
`enrichment_failed`, `model_error`, etc.). API route handlers do one
`.match()` and turn the result into `{ ok: true, data }` or
`{ ok: false, error }`. The benefit: every error path is a named branch
in the code, the type system enforces handling them, and exceptions
flowing up to Next.js's error boundary become rare.

**Pino with `requestId` threading.** `src/lib/logger.ts` is a child-logger
factory that takes a `requestId` (one per inbound request, generated with
`nanoid` at the route handler) and threads it into every downstream log
line. The logs are JSON. The result: a Vercel log drain piped to any
SaaS-grade tool gives you single-request trace timelines without any
extra instrumentation.

**Promptfoo evals run in CI on agent changes.** `.github/workflows/evals.yml`
runs the 20-case suite whenever `src/agents/**` or `evals/**` changes in a
PR. The agent's behaviour is enforced — change the system prompt, you
have to defend it against the suite. Most freelance LLM apps skip this
because evals feel like overhead; on a chat agent that the user is paying
$350 to talk to, they're table stakes.

**Sliding-window rate limit, not token bucket.** For a free-demo gate,
fairness over burst is the right tradeoff: a token bucket would let
someone with 24 hours of saved-up tokens fire 24 requests at once.
Sliding window distributes them evenly. `@upstash/ratelimit` makes the
implementation a single config object.

**Magic-link auth (no passwords).** `@supabase/ssr` mirrors cookies onto
both the request and response in middleware, calls `getUser()` to refresh
the JWT on every request (not `getSession()`, because the latter doesn't
refresh). The trade-off: every request makes a Supabase round-trip;
the win: no password hashing, no reset flow, no breach surface for
credential dumps.

**Strictest tsconfig flags.** `strict` + `noUncheckedIndexedAccess` +
`exactOptionalPropertyTypes`. The first is standard; the second catches
the entire class of `arr[0]` bugs by making indexed access return `T |
undefined`; the third stops `{}` from satisfying `{ x?: string }` for
real. Together they catch a long tail of subtle bugs at compile time.

**Versioned system prompts.** `src/agents/prompts/chat-system.ts` exports
a prompt with an embedded version string (`v 2026-05-07-a`). The
`/api/chat` SSE emits `{ promptVersion }` on `done`. Production logs
record which prompt version answered which question, so a regression
narrows to a specific prompt change.

**`@mozilla/readability` + `dompurify` for extraction.** Reusing Firefox
Reader Mode's extractor sidesteps a long list of dirty edges in HTML
parsing — boilerplate, ads, nav chrome, side panels. Sanitising with
`dompurify` afterwards is belt-and-braces against script injection from
the scraped pages.

---

## Eval harness

The chat agent has a 20-case promptfoo suite under `evals/cases/`. The
cases cover:

| # | Theme |
|---|---|
| 01 | Basic services question, factual lookup |
| 02 | No-hallucination on empty chunks |
| 03 | Citation format compliance |
| 04 | Tool-use signal with sparse retrieval |
| 05 | Homepage redirect handling |
| 06 | robots-blocked target site |
| 07 | JS-only site (no extractable text) |
| 08 | Multi-language content |
| 09 | Very short / very long content (09 + 10) |
| 11 | Empty business profile |
| 12 | Ambiguous question |
| 13 | Off-topic refusal |
| 14 | Team page extraction |
| 15 | Pricing question |
| 16 | Hours question |
| 17 | Location question |
| 18 | Contradictory chunks |
| 19 | Tone — friendly but not effusive |
| 20 | Multiple citations in one answer |

Run locally: `pnpm evals` (requires `ANTHROPIC_API_KEY`).

CI runs the same suite on PRs that touch `src/agents/**` or `evals/**`,
gated by the `ANTHROPIC_API_KEY` GitHub Actions secret.

---

## Deploy

This repo deploys cleanly to Vercel. After the first `vercel deploy --yes`:

### Env vars

Paste the 12 keys from the table above into Vercel Dashboard → Project →
Settings → Environment Variables for the **Production** environment, then
trigger a deploy: `vercel --prod --yes`.

### Database

Apply both migrations to your Supabase project (Dashboard → SQL editor):

1. `supabase/migrations/20260507000001_init.sql` — vector extension,
   `leads`, `searches`, `search_leads`, `lead_documents`, RLS policies, the
   `match_lead_documents` SQL function used by the chat agent.
2. `supabase/migrations/20260508000001_auth_and_user_data.sql` —
   `profiles` (with `handle_new_user()` trigger on `auth.users`),
   `saved_leads`, a nullable `searches.user_id` column. **Required**
   before `/sign-in`, `/dashboard/**`, and `saved_leads` will work.

### Stripe

v1 deliberately doesn't call Stripe server-side. Paste your existing $350
Stripe Payment Link URL into `NEXT_PUBLIC_STRIPE_PAYMENT_LINK` and the
`/pricing` page uses it as a plain anchor href. v2 will move to Checkout
Sessions to support subscriptions.

---

## Project layout

```
app/                  Next.js App Router
  (marketing)/        Landing page + shared marketing layout
  (auth)/             Sign-in / sign-up / check-email
  (app)/dashboard/    Authenticated dashboard (home, searches, saved, billing, settings)
  api/                Route handlers
    gate/             Upstash sliding-window rate-limit
    verify-email/     DNS MX lookup
    search/           3-tier cache flow
    enrich/[leadId]/  Idempotent website fetch + embed
    chat/[leadId]/    SSE Claude streaming + citations
  auth/callback/      Supabase OAuth callback
  results/[id]/       Search results (3 lead cards)
  leads/[id]/         Single-lead chat
  pricing/            Pricing page
  layout.tsx          Root layout
  globals.css         Editorial-technical design tokens

src/
  agents/             Chat agent + versioned prompts
    prompts/          chat-system.ts (versioned)
    website-rag-agent.ts
  app/                Server actions (auth, saved-leads, profile)
  components/         Search form, lead card, chat panel, footer
  integrations/       Apify + AnyMailFinder clients
  lib/                env, supabase, upstash, logger, http, types, normalize, result
  rag/                Chunker + embedder
  services/           Search (3-tier cache), Enrichment (website → embed)

supabase/migrations/  SQL migrations checked in
evals/                promptfoo config + 20 starter cases
tests/                Vitest unit tests
notes/                Locked design system + aesthetic direction
.github/workflows/    ci.yml + evals.yml
middleware.ts         @supabase/ssr session refresh + route gating
```

A deeper system walkthrough, including the full data model and failure
modes, lives in [`ARCHITECTURE.md`](./ARCHITECTURE.md).

---

## Roadmap

- **Stripe Checkout Sessions** (replacing the v1 Payment Link) for
  monthly + yearly tiers.
- **Standalone .com domain** and removal of the `tedca.org/demo` mount.
- **Eval suite expansion** from 20 to 50 cases, including a contradictory-
  sources regression case and a tone-on-multilingual case.
- **Saved-lead notes + tagging** in the dashboard.
- **Webhook for new-lead enrichment** so the corpus expands during
  off-hours.

---

## License

[MIT](./LICENSE)
