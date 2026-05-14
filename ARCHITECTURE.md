# Architecture

How LeadFinder is wired, and why each piece is the shape it is.

This document goes deeper than the README. Read this if you want to
understand the data model, the failure modes, the why behind the
`neverthrow` + Pino + `requestId` triad, or the exact RAG pipeline.

---

## Overview

```mermaid
sequenceDiagram
    participant U as User (browser)
    participant SF as SearchForm (client)
    participant Gate as /api/gate
    participant Search as /api/search
    participant SB as Supabase
    participant Apify
    participant AMF as AnyMailFinder
    participant Enrich as /api/enrich/[id]
    participant Fetch as website-fetcher
    participant Chat as /api/chat/[id] (SSE)
    participant Claude as Claude Sonnet 4.5

    U->>SF: industry + location + email
    SF->>Gate: POST { email }
    Gate->>SB: Upstash sliding-window check
    Gate-->>SF: { allowed, remaining }

    SF->>Search: POST { email, industry, location }
    Search->>SB: Tier 1 — query cache lookup
    alt Tier 1 hit
        SB-->>Search: same lead set
    else Tier 2 try
        Search->>SB: corpus hit on category + city
        alt Tier 2 hit
            SB-->>Search: stitched lead set
        else Tier 3 cold scrape
            Search->>Apify: Google Maps query
            Apify-->>Search: top-N places
            Search->>SB: upsert leads (dedup on google_place_id)
            loop until target leads enriched
                Search->>AMF: verify owner_email(domain)
                AMF-->>Search: { email, status }
                Search->>SB: update leads.owner_email + status
            end
        end
    end
    Search->>SB: insert searches + search_leads
    Search-->>SF: { search_id, leads[], cache_tier, duration_ms }

    U->>U: navigate to /leads/[id]
    U->>Enrich: POST (idempotent, skip if <30d)
    Enrich->>Fetch: website-fetcher (readability + dompurify)
    Fetch-->>Enrich: clean text per page
    Enrich->>SB: chunks + embeddings (text-embedding-3-small)

    U->>Chat: POST { question }
    Chat->>SB: match_lead_documents() vector search
    SB-->>Chat: top-k chunks with citations
    Chat->>Claude: system prompt + question + chunks
    Claude-->>Chat: streamed tokens
    Chat-->>U: SSE: session → citations → tokens... → done
```

---

## Subsystems

### 1. The 3-tier cache (`src/services/search.ts`)

The single most important file in the repo. Three checks against the
shared corpus, in this order:

1. **Tier 1 — query hit**. SELECT from `searches` where
   `(industry_normalized, location_normalized)` matches and
   `created_at >= now() - 90 days`. If the row has
   `>= SEARCH_TARGET_LEADS` joined `search_leads`, return them.
2. **Tier 2 — corpus hit**. SELECT from `leads` where `primary_category`
   ILIKE the normalized industry and `formatted_address` ILIKE the
   location, with `last_scraped_at` within 90 days and a verified
   `owner_email`. If we have enough, return them.
3. **Tier 3 — cold scrape**. Run Apify's
   `compass~crawler-google-places` actor, upsert each place into
   `leads` (deduping by `google_place_id`), then call AnyMailFinder
   per domain until we hit the target. Bounded by `SEARCH_MAX_AMF_CALLS`
   so a long tail of unverifiable domains doesn't blow the budget.

Every search writes one row to `searches` and N rows to `search_leads`.
This is how Tier 1 stays cheap: a future identical query reads the
junction and skips the actual lead lookup.

### 2. Agentic RAG (`src/services/enrichment.ts`, `src/rag/*`, `src/agents/*`)

Per lead, on demand:

1. `src/lib/website-fetcher.ts` — fetches up to a small set of pages
   (`/`, `/about`, `/team`, `/services`, `/blog`) with a polite user
   agent, follows one level of redirects, respects `robots.txt`.
2. `@mozilla/readability` extracts the article-like core of each page;
   `dompurify` sanitises the HTML.
3. `src/rag/chunker.ts` splits the cleaned text into overlapping
   semantic chunks with the source URL attached as metadata.
4. `src/rag/embedder.ts` calls `openai` with
   `text-embedding-3-small` and writes vectors into
   `lead_documents.embedding`.
5. At chat time, `/api/chat/[leadId]` runs `match_lead_documents()` —
   a SQL function defined in the migration — to vector-search the
   per-lead document store.
6. The top-k chunks (labeled `[1]`, `[2]`, `[3]`...) get handed to Claude
   Sonnet 4.5 with `src/agents/prompts/chat-system.ts` as the system
   prompt. Streaming output. Citation chips emit ahead of the tokens.

The prompt has five hard rules; the eval suite (`evals/cases/`) is 20
test cases that verify each one stays true across changes.

### 3. Auth (`@supabase/ssr` + `middleware.ts`)

Magic link only. The middleware mirrors cookies onto both request and
response on every request and calls `supabase.auth.getUser()` (not
`getSession()`, because that doesn't refresh the JWT). Gates:

- `/dashboard/**` → must be authed, else redirect to
  `/sign-in?next=<path>`.
- `/sign-in`, `/sign-up` → if authed, redirect to `/dashboard`.

Server actions in `src/app/_actions/auth.ts` own
`signInWithMagicLink` (issues an OTP via Supabase) and `signOut`. The
auth callback at `app/auth/callback/route.ts` consumes the link.

### 4. API routes

| Route | Method | Role |
|---|---|---|
| `/api/verify-email` | POST | DNS MX lookup pre-check |
| `/api/gate` | POST | Upstash sliding-window rate-limit |
| `/api/search` | POST | The 3-tier cache flow |
| `/api/enrich/[leadId]` | POST | Idempotent website fetch + embed |
| `/api/chat/[leadId]` | POST | SSE chat with citations |

Every handler:
- Generates a `requestId` with `nanoid` and threads it into the logger.
- Validates the payload with a Zod schema.
- Calls one service function that returns `Result<T, ApiError>`.
- `.match()`'s the result into `{ ok: true, data, requestId }` or
  `{ ok: false, error, requestId }`.

The shape of every response is the same. Frontend code can rely on
`if (!response.ok) handle(response.error)` without branching per route.

### 5. Errors (`src/lib/result.ts` + `apiErr`)

`Result<T, E>` from `neverthrow`. The `ApiError` union has explicit
variants: `validation_error`, `rate_limited`, `not_found`,
`upstream_error`, `enrichment_failed`, `model_error`,
`db_error`, `unauthorized`. Service code never throws for predictable
failures; it returns an `err(apiErr(...))`. Throws are reserved for
"this should not have happened" (programmer error).

### 6. Logging (`src/lib/logger.ts`)

A pino factory. Top of every route handler:

```ts
const requestId = nanoid();
const log = makeLogger({ requestId, route: "/api/search" });
log.info({ industry, location }, "search.start");
```

Pino's default JSON output makes Vercel log drains parseable by any
SaaS-grade observability tool. The `requestId` field lets you reconstruct
a per-request timeline across route → service → integration → SQL.

### 7. Env validator (`src/lib/env.ts`)

One file. Reads every `process.env.*` once, parses through a Zod
schema, crashes loud on a missing or malformed value. Anywhere else in
the codebase that wants an env value imports `env.SUPABASE_URL` rather
than `process.env.SUPABASE_URL`. The benefits: typo-proof, fully typed,
boots with a single readable error rather than 200ms-into-a-request.

### 8. Rate limit (`src/lib/upstash.ts`)

Two sliding-window limiters built on `@upstash/ratelimit`:

- 1 demo per email per day
- 3 demos per IP per day

Sliding-window over token-bucket because for a free-demo gate, fairness
matters more than burst. Both keys live in Upstash Redis.

---

## Data model

```mermaid
erDiagram
    leads ||--o{ search_leads : "appears in"
    leads ||--o{ lead_documents : "has chunks"
    leads ||--o{ saved_leads : "saved by users"
    searches ||--o{ search_leads : "returns"
    searches }o--|| profiles : "(nullable) belongs to"
    profiles ||--o{ saved_leads : "saves"

    leads {
        uuid id PK
        text google_place_id UK
        text business_name
        text domain
        text city
        text state
        text primary_category
        text owner_email
        text owner_email_status
        text enrichment_status
        timestamptz last_enriched_at
        timestamptz last_scraped_at
        vector(1536) embedding
    }
    lead_documents {
        uuid id PK
        uuid lead_id FK
        text source_type
        text source_url
        text content
        vector(1536) embedding
    }
    searches {
        uuid id PK
        uuid user_id FK "nullable for anon demo"
        text industry
        text industry_normalized
        text location_normalized
        int cache_tier
        int leads_found
        timestamptz created_at
    }
    search_leads {
        uuid search_id FK
        uuid lead_id FK
        int rank
    }
    profiles {
        uuid id PK "= auth.users.id"
        text email
        text full_name
        timestamptz created_at
    }
    saved_leads {
        uuid id PK
        uuid user_id FK
        uuid lead_id FK
        text notes
        timestamptz created_at
    }
```

Notes on the schema:

- `leads.embedding` exists but is currently used only for cross-lead
  similarity (future feature). The active RAG path uses
  `lead_documents.embedding`.
- `leads.primary_category` is normalized — `"dentist"`, `"plumber"`,
  `"roofing"`. The raw Google categories live in `google_categories[]`.
- `leads.owner_email_status` is `'verified' | 'guess' | 'failed'`
  — never `null` once an enrichment attempt has run. This lets the UI
  render the chip without an extra null branch.
- Vector indexes: HNSW on `leads.embedding` and `lead_documents.embedding`
  (with `vector_cosine_ops`).
- RLS policies: anyone can SELECT `leads` (corpus is shared);
  `searches` and `saved_leads` are scoped to the owning user via
  `auth.uid()` policies.
- `match_lead_documents(query_embedding vector, lead_id_filter uuid, match_threshold float, match_count int)`
  is a SQL function defined in the migration; the chat agent calls it
  via Supabase RPC.

---

## Deployment topology

```
User → Vercel (Next.js 15, Node 20 runtime)
       ├── /api/* serverless routes
       ├── App Router pages (RSC)
       └── middleware.ts (Edge or Node, per Next.js default)

Vercel → Supabase
         ├── auth.users + profiles
         ├── leads + lead_documents (pgvector HNSW)
         ├── searches + search_leads
         └── saved_leads

Vercel → Upstash Redis (sliding-window rate limit)

Vercel → Apify (cold scrape, Tier 3)
Vercel → AnyMailFinder (owner email verification, Tier 3)
Vercel → OpenAI (embeddings, text-embedding-3-small)
Vercel → Anthropic (chat agent, Claude Sonnet 4.5)
```

### Env var matrix

12 keys, see [README → Environment variables](./README.md#environment-variables).

Service-role keys never leak to the browser. The two `NEXT_PUBLIC_*` keys
that ship to the client (`SUPABASE_URL`, `SUPABASE_ANON_KEY`) are
gated by Supabase RLS.

---

## Security

- **RLS on every per-user table**. `searches` and `saved_leads` policies
  enforce `auth.uid() = user_id`. The corpus tables (`leads`,
  `lead_documents`) are SELECT-able by anyone — the corpus is shared.
- **Service-role key never crosses the network**. Only used in
  server-side route handlers + the migration tooling. Browser code uses
  the anon key.
- **Upstash sliding-window** on the gate route bounds the cost of a
  scraping attack to `min(3 demos/IP/day, 1 demo/email/day)`.
- **`dompurify`** sanitises HTML pulled from external sites before any
  rendering, even though the chat agent's output is the only place
  that text reaches the user.
- **CSRF** handled by Next.js App Router defaults — server actions and
  `POST` route handlers verify origin headers.
- **No password storage**. Magic link only via Supabase.
- **`/api/chat` rate limit** is **not** currently enforced — every
  authenticated user can fire unbounded chat requests. See Future work.
- **Audit logging**: every API request is logged with `requestId` +
  user info via Pino. Drained to Vercel logs; production should drain
  these into an immutable bucket for forensics.

---

## Performance considerations

- **Tier 1 latency budget: 200 ms.** Hit by a single indexed SELECT on
  `searches` + a `search_leads` join. Validated by the `searches_idx`
  on `(industry_normalized, location_normalized, created_at desc)`.
- **Tier 2 latency budget: 2 s.** Index on
  `leads (primary_category, city, state)` makes the corpus lookup an
  index scan rather than a sequential scan.
- **Tier 3 latency: 30-50 s.** Dominated by Apify's actor run.
  AnyMailFinder calls happen in series today; parallelising them
  inside `SEARCH_MAX_AMF_CALLS` is a low-risk follow-up.
- **Embeddings are batched per page**, not per chunk. One OpenAI call
  emits embeddings for all chunks of a page; the bottleneck is
  `text-embedding-3-small`'s API latency, not the chunk count.
- **HNSW index on `lead_documents.embedding`** keeps vector search
  sub-50ms even as the corpus grows past ~10k chunks.
- **SSE streaming**: time to first token is ~600-900 ms (Anthropic SDK
  + Vercel cold-start tax). Subsequent tokens are <50 ms each.
- **Citations render before tokens**. The SSE protocol emits the
  retrieval result as a `citations` event before Claude has produced
  any text, so the UI can render placeholder citation chips while the
  first sentence is still streaming.

---

## Failure modes

| Failure | Behaviour |
|---|---|
| Supabase 5xx during cache lookup | `Result.err(apiErr('db_error'))`, route returns `{ ok: false, error }`. No fallback. |
| Apify quota exhausted | `enrichment_failed`. Tier 3 returns partial result with `cache_partial_count`. UI can render what we have. |
| AnyMailFinder rate limit | Same — partial result with status `'failed'` on the lead. |
| Claude 5xx during chat | SSE `error` event with message. The session row is already written; the user can retry without losing history. |
| OpenAI embedding 5xx during enrich | `enrichment_failed`. Lead remains queryable from cache; chat will return a "no enrichment yet" message. |
| Upstash 5xx during gate | Currently fails closed (deny). Should probably fail open with a strict downstream limit — see Future work. |
| robots-blocked website | `website-fetcher` returns empty content; chunker produces zero chunks; chat agent answers per the system prompt: "I don't have enough information from the website to answer that." Eval case 06 covers this. |
| JS-only website | Same path as above (`@mozilla/readability` returns empty). Eval case 07 covers this. |
| Multi-language content | Embedded as-is; Claude handles. Eval case 08 covers this. |

The design principle: every predictable failure has a typed `ApiError`
variant. The UI always knows what to render. Unknown failures (network
errors, OOM) bubble up as 500s but log a `requestId` so they're
traceable.

---

## Testing

- **Vitest unit tests** (`tests/`): 16 cases across `chunker`,
  `normalize`, and `result` helpers. Run with `pnpm test`.
- **Promptfoo eval suite** (`evals/`): 20 cases against the chat agent.
  Run with `pnpm evals`.
- **CI** (`.github/workflows/ci.yml`): lint + typecheck + test on
  every push to `main` and every PR.
- **Evals CI** (`.github/workflows/evals.yml`): runs the promptfoo
  suite on PRs that touch `src/agents/**` or `evals/**`. Gated by
  `ANTHROPIC_API_KEY` GitHub Actions secret.

Tests are deliberately narrow today — the most-changed code (chunker,
normalize, result) has the most coverage; the more-stable code
(database queries, integration clients) is exercised end-to-end via
the eval harness.

---

## Future work

In rough priority order:

1. **Rate limit `/api/chat`**. The gate covers anonymous demos but
   authenticated users can fire unbounded chat. Add a per-user
   sliding-window of (say) 100 chats/hour to bound Claude spend.

2. **Stripe Checkout Sessions** instead of the v1 Payment Link.
   Enables monthly + yearly tiers, refunds via API, and customer
   portal. `src/integrations/stripe.ts` doesn't exist yet — it would.

3. **Parallelise AnyMailFinder calls in Tier 3**. Today they run in
   series inside `SEARCH_MAX_AMF_CALLS`. Parallelism of 3-4 would cut
   cold-search latency from 30-50 s toward 15-25 s with negligible
   risk on AnyMailFinder's per-second budget.

4. **Cache `match_lead_documents` results per (lead_id, question_hash)**.
   Repeat questions on a hot lead would hit a 1-hour cache and skip
   both the vector search and the Claude call.

5. **Open the gate fail-open**. Today, an Upstash outage denies every
   demo request. A bounded fail-open (allow but throttle harder
   downstream) keeps demos working when Upstash isn't.

6. **Webhook for new-lead enrichment**. Today enrichment is on-demand
   when the user opens a lead. A Supabase webhook on `INSERT INTO leads`
   could kick off `/api/enrich` async so day-two chat is instant.

7. **Saved-lead notes + tagging** in the dashboard. The DB column
   already exists; the UI doesn't.

8. **Expand the eval suite from 20 → 50 cases**. Top of the wish list:
   contradictory-sources regression case (different chunks claim
   different pricing), tone-on-multilingual case (does politeness
   degrade when the source is Spanish?).

9. **Move the chat agent's system prompt to a separate file with a
   schema check at boot**. Today it's a TypeScript constant; making it
   a `.md` validated against a Zod schema would let non-engineers
   review changes without `git diff src/agents/prompts/chat-system.ts`.
