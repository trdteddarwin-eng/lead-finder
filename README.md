# LeadFinder

> Find the owner of any local business in 60 seconds. Then chat with an AI that has already read their website.

A production micro-SaaS built with Next.js 15, Supabase + pgvector, Anthropic, and a custom 3-tier cache that makes most searches feel instant.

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
day-2 hit Tier 1 in under 200ms. New industries in cities we already
cover hit Tier 2 in under 2s. Only genuinely new combinations pay for
an Apify run.

---

## Local development

```bash
# 1. Install
pnpm install

# 2. Environment
cp .env.example .env.local
# Fill in real values for SUPABASE_*, UPSTASH_*, APIFY_*, ANYMAILFINDER_*,
# ANTHROPIC_API_KEY, OPENAI_API_KEY.

# 3. Apply database migration
# Open the Supabase Dashboard -> SQL editor for your project, paste in:
#   supabase/migrations/20260507000001_init.sql
# (or run `psql $SUPABASE_DB_URL -f supabase/migrations/20260507000001_init.sql`)

# 4. Run
pnpm dev
# -> http://localhost:3000
```

### pnpm commands

| Command | What it does |
|---|---|
| `pnpm dev` | Local dev server (Next.js, port 3000) |
| `pnpm build` | Production build |
| `pnpm start` | Run the production build |
| `pnpm lint` | ESLint (Next core-web-vitals config) |
| `pnpm typecheck` | `tsc --noEmit` with strict + noUncheckedIndexedAccess + exactOptionalPropertyTypes |
| `pnpm test` | Vitest unit tests |
| `pnpm evals` | promptfoo eval harness against the chat agent |

---

## Environment variables

| Key | Purpose | Where to get it |
|---|---|---|
| `SUPABASE_URL` | Project base URL | Supabase Dashboard - Settings - API |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side write key (bypasses RLS) | Supabase Dashboard - Settings - API (service_role secret) |
| `UPSTASH_REDIS_REST_URL` | Redis URL for sliding-window rate-limit | Upstash Console - your DB - REST API |
| `UPSTASH_REDIS_REST_TOKEN` | Redis token | Upstash Console - your DB - REST API |
| `APIFY_API_TOKEN` | Apify API token (compass~crawler-google-places actor) | Apify Console - Account - Integrations |
| `ANYMAILFINDER_API_KEY` | Owner-email enrichment | AnyMailFinder app - Account - API |
| `ANTHROPIC_API_KEY` | Claude (chat agent) | Anthropic Console - Settings - Keys |
| `OPENAI_API_KEY` | Embeddings only (text-embedding-3-small) | OpenAI Platform - API keys |
| `NEXT_PUBLIC_STRIPE_PAYMENT_LINK` | URL of your existing $350 Stripe Payment Link | Stripe Dashboard - Payment Links |
| `NEXT_PUBLIC_APP_URL` | Public URL of the deployment (used for OG/SEO) | Your Vercel domain |
| `LOG_LEVEL` | pino log level (default `info`) | n/a |

---

## How the cache layers work

Every search has the same three-stage sieve:

### Tier 1 - Query cache hit

Look up the most recent row in `searches` where
`(industry_normalized, location_normalized)` matches and `created_at >= now() - 90 days`.
If we have it AND that search returned >= `SEARCH_TARGET_LEADS` joined leads,
return the same lead set. Cost: 1 SELECT. Latency: <200ms.

### Tier 2 - Corpus hit

We've never seen the exact query string before, but we've already scraped
businesses in this category + city for someone else. Look in `leads`
directly for fresh rows (last_scraped_at within 90d) that match
`primary_category` ILIKE and `formatted_address` ILIKE for the location
tokens, and have an enriched `owner_email`. If we find >= target, stitch a
result. Cost: 1 SELECT. Latency: <2s.

### Tier 3 - Cold scrape

Run the Apify Google Maps actor for `<industry> in <location>`,
upsert each place into `leads` (deduping by `google_place_id`), then loop
through the results calling AnyMailFinder until we have
`SEARCH_TARGET_LEADS` enriched owner emails (max `SEARCH_MAX_AMF_CALLS`
attempts). Cost: ~$0.07 Apify + up to 8 * $0.05 AMF = ~$0.47/search worst
case. Latency: 30-50s.

Every search writes one row to `searches` and N rows to `search_leads`,
so future Tier 1 hits know exactly which leads to return at which rank.

---

## API contract

### POST /api/verify-email

DNS MX lookup pre-check before the gate.

```json
// Request
{ "email": "you@example.com" }

// Response
{ "ok": true, "data": { "valid": true, "reason": "MX records found" }, "requestId": "..." }
```

### POST /api/gate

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

### POST /api/search

The 3-tier cache flow.

```json
// Request
{ "email": "you@example.com", "industry": "roofing", "location": "Austin, TX" }

// Response
{
  "ok": true,
  "data": {
    "search_id": "uuid",
    "leads": [ { "id": "uuid", "business_name": "...", "owner_email": "...", "owner_email_status": "verified", ... } ],
    "cache_tier": 3,
    "cache_partial_count": 0,
    "total_scraped": 10,
    "duration_ms": 32145
  },
  "requestId": "..."
}
```

### POST /api/enrich/[leadId]

Idempotent. Triggers website fetch + chunk + embed for one lead.
Skips if `last_enriched_at < 30 days` unless `?force=1` is passed.

```json
// Response
{ "ok": true, "data": { "skipped": false, "pagesFetched": 4, "chunksWritten": 23 }, "requestId": "..." }
```

### POST /api/chat/[leadId]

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

## Deploy

This repo deploys cleanly to Vercel. After the first `vercel deploy --yes`:

### First deploy - paste these env vars into the Vercel dashboard

In Vercel Dashboard - Project - Settings - Environment Variables, add for the
**Production** environment:

```
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY
UPSTASH_REDIS_REST_URL
UPSTASH_REDIS_REST_TOKEN
APIFY_API_TOKEN
ANYMAILFINDER_API_KEY
ANTHROPIC_API_KEY
OPENAI_API_KEY
NEXT_PUBLIC_STRIPE_PAYMENT_LINK
NEXT_PUBLIC_APP_URL
```

After saving them, trigger a production deploy: `vercel --prod --yes`.

### Database setup

Apply `supabase/migrations/20260507000001_init.sql` to your Supabase project
once. The migration creates the `vector` extension, all tables, indexes, RLS
policies, and the `match_lead_documents` SQL function used by the chat agent.

### Stripe

We're intentionally not running the Stripe API server-side in v1. Just paste
your existing $350 Payment Link URL into `NEXT_PUBLIC_STRIPE_PAYMENT_LINK`
and the /pricing page will use it as a plain anchor href.

---

## Eval harness

The chat agent has a 20-case promptfoo suite under `evals/cases/`.

Run locally: `pnpm evals` (requires `ANTHROPIC_API_KEY`).

CI runs the same suite on PRs that touch `src/agents/**` or `evals/**`,
gated by the `ANTHROPIC_API_KEY` GitHub Actions secret.

---

## Project layout

```
app/                  Next.js App Router
  (marketing)/        Landing + shared layout
  api/                Route handlers (gate, verify-email, search, enrich, chat)
  results/[id]/       Results page
  leads/[id]/         Single-lead chat page
  pricing/            Pricing page
src/
  agents/             Chat agent + versioned prompts
  components/         UI components
  integrations/       Apify + AnyMailFinder clients
  lib/                env, supabase, upstash, logger, http, types, normalize, result
  rag/                Chunker + embedder
  services/           Search (3-tier cache), Enrichment (website -> embed)
supabase/
  migrations/         SQL migrations checked in
evals/                promptfoo config + 20 starter cases
tests/                Vitest unit tests
```

---

## License

[MIT](./LICENSE)
