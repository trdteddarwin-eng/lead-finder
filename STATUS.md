# LeadFinder - Build Status

Date: 2026-05-07

## What is built

The full v1 scaffold is in place and locally verified:

- **Next.js 15 App Router** with TypeScript strict
  (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`)
- **5 API routes**: `/api/gate`, `/api/verify-email`, `/api/search`,
  `/api/enrich/[leadId]`, `/api/chat/[leadId]` (SSE)
- **3-tier cache** in `src/services/search.ts`: query cache hit -> corpus hit
  -> Apify+AnyMailFinder cold scrape
- **Agentic RAG**: `src/agents/website-rag-agent.ts`,
  `src/services/enrichment.ts`, `src/lib/website-fetcher.ts`,
  `src/rag/{chunker,embedder}.ts`
- **Versioned prompt** at `src/agents/prompts/chat-system.ts` (v 2026-05-07-a)
- **Upstash sliding-window** rate limit (`src/lib/upstash.ts`)
  for 1/email/day + 3/IP/day
- **Result<T,E>** pattern via `neverthrow` everywhere predictable failures
  exist; `apiErr` discriminated union for API errors
- **Pino structured logging** with `requestId` threaded through
- **Single-source env validator** in `src/lib/env.ts` (Zod, crashes loud)
- **Constants file** for every magic number
- **Supabase migration** at `supabase/migrations/20260507000001_init.sql`
  with `vector` ext, all tables, indexes, RLS policies, and a
  `match_lead_documents` SQL function
- **Auth + per-user data migration** at
  `supabase/migrations/20260508000001_auth_and_user_data.sql` —
  adds `profiles` (with `handle_new_user()` trigger on `auth.users`),
  `saved_leads`, a nullable `searches.user_id` column, plus RLS
  policies. **MUST be applied via the Supabase SQL editor** before
  the auth/dashboard surface will work in production.
- **UI**: marketing landing with radar-sweep hero + search form;
  results page with 3 lead cards; per-lead detail with streaming chat panel;
  pricing page using the existing Stripe Payment Link
- **20-case promptfoo eval suite** under `evals/cases/`
- **Vitest unit tests** (16 passing) in `tests/`
- **GitHub Actions**: `ci.yml` (lint + typecheck + test) and `evals.yml`
- **Conventional commits**, MIT license, README with Mermaid diagram +
  full env-var explainer + API contract section

## Local build status

- `pnpm install --ignore-scripts` ✓ (pnpm 9.15.9; --ignore-scripts is
  required because promptfoo's transitive `better-sqlite3` native build
  fails on Python 3.14 - it's only used by promptfoo's local-only db,
  not by the app at runtime)
- `pnpm typecheck` ✓
- `pnpm lint` ✓ (no warnings or errors)
- `pnpm test` ✓ (16/16 passing - normalize, chunker, result)
- `pnpm build` ✓ (production build with placeholder env vars)

## What's NOT yet wired (user-side actions required)

1. **Real Supabase project**: paste
   `supabase/migrations/20260507000001_init.sql` into the SQL editor of
   your Supabase project once.
2. **Real Upstash Redis** instance (REST URL + token).
3. **Real Apify, AnyMailFinder, Anthropic, OpenAI** API keys.
4. **Vercel env vars**: paste the 8 server keys + 2 public keys into
   the Vercel project's Environment Variables page (see README -> "First deploy").
5. **First production deploy** — currently only a preview deploy exists.
6. **GitHub Actions secret** `ANTHROPIC_API_KEY` for the eval workflow.

## Repo

https://github.com/trdteddarwin-eng/lead-finder

## First Vercel preview deploy

https://lead-finder-c1kcxwxyn-teds-projects-b727ef11.vercel.app

The preview will throw 500s at runtime until env vars are added in the
Vercel dashboard (expected). The build itself succeeded, the static
landing page renders, and routes are wired - but every API route depends
on real keys. Add the 8 server keys + 2 public keys (see README) and
trigger a production deploy with `vercel --prod --yes`.

## Next user actions (in order)

1. Create a Supabase project and run
   `supabase/migrations/20260507000001_init.sql` in the SQL editor.
2. Create an Upstash Redis DB; copy REST URL + token.
3. Grab API keys for Apify, AnyMailFinder, Anthropic, OpenAI.
4. Paste all 10 env vars (8 secret + 2 public) into the Vercel project
   Environment Variables page (Production environment).
5. Add `ANTHROPIC_API_KEY` as a GitHub Actions secret for the eval workflow.
6. Run `vercel --prod --yes` to promote to a production URL, then point
   your custom domain at it (optional).
7. (Optional) `pnpm evals` locally to verify the 20 prompt cases pass
   against your ANTHROPIC_API_KEY before opening the first PR.
