-- LeadFinder initial schema
-- Apply via Supabase Dashboard SQL editor or `psql $SUPABASE_DB_URL -f this-file`
-- Order matters: extensions -> tables -> indexes -> RLS policies.

create extension if not exists vector;
create extension if not exists pgcrypto;

-- =========================================================================
-- leads: every business we've ever found. ONE row per Google Place.
-- =========================================================================
create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  google_place_id text unique not null,
  business_name text not null,
  domain text,
  city text,
  state text,
  country text default 'US',
  formatted_address text,
  lat double precision,
  lng double precision,
  primary_category text,                      -- normalized: 'dentist', 'plumber'
  google_categories text[],                   -- raw from Apify
  phone text,
  website text,
  google_rating double precision,
  google_review_count integer,
  owner_name text,
  owner_email text,
  owner_email_verified_at timestamptz,
  owner_email_status text,                    -- 'verified' | 'guess' | 'failed'
  enrichment_status text default 'pending',   -- 'pending' | 'partial' | 'complete' | 'failed'
  last_enriched_at timestamptz,
  first_scraped_at timestamptz default now(),
  last_scraped_at timestamptz default now(),
  scrape_count integer default 1,
  embedding vector(1536)
);
create index if not exists leads_category_city_idx on leads (primary_category, city, state);
create index if not exists leads_domain_idx on leads (domain);
create index if not exists leads_embedding_idx on leads using hnsw (embedding vector_cosine_ops);

-- =========================================================================
-- lead_documents: documents fetched from each lead's company website (RAG).
-- =========================================================================
create table if not exists lead_documents (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  source_type text not null,                  -- 'homepage' | 'about' | 'team' | 'services' | 'blog' | 'other'
  source_url text not null,
  title text,
  content text not null,
  content_hash text,                          -- sha256 of content; detect changes
  fetched_at timestamptz default now(),
  expires_at timestamptz,
  embedding vector(1536)
);
create index if not exists lead_documents_lead_idx on lead_documents (lead_id);
create index if not exists lead_documents_embedding_idx on lead_documents using hnsw (embedding vector_cosine_ops);

-- =========================================================================
-- searches: every search a user runs.
-- =========================================================================
create table if not exists searches (
  id uuid primary key default gen_random_uuid(),
  user_email text not null,
  user_ip inet,
  industry text not null,
  location text not null,
  industry_normalized text not null,
  location_normalized text not null,
  query_embedding vector(1536),
  leads_found integer default 0,
  cache_tier integer,                         -- 1 (query cache hit), 2 (corpus hit), 3 (cold scrape)
  cache_partial_count integer default 0,      -- 0 if full hit; >0 if some came from cache, rest scraped
  apify_cost_usd numeric(10,4) default 0,
  amf_cost_usd numeric(10,4) default 0,
  anthropic_cost_usd numeric(10,4) default 0,
  openai_cost_usd numeric(10,4) default 0,
  duration_ms integer,
  created_at timestamptz default now()
);
create index if not exists searches_email_idx on searches (user_email);
create index if not exists searches_ip_idx on searches (user_ip);
create index if not exists searches_norm_idx on searches (industry_normalized, location_normalized);

-- =========================================================================
-- search_leads: which leads were returned in which search (and at what rank).
-- =========================================================================
create table if not exists search_leads (
  search_id uuid references searches(id) on delete cascade,
  lead_id uuid references leads(id) on delete cascade,
  rank integer not null,
  primary key (search_id, lead_id)
);

-- =========================================================================
-- chat_sessions / chat_messages: chat over a specific lead.
-- =========================================================================
create table if not exists chat_sessions (
  id uuid primary key default gen_random_uuid(),
  user_email text,
  lead_id uuid not null references leads(id) on delete cascade,
  created_at timestamptz default now()
);

create table if not exists chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references chat_sessions(id) on delete cascade,
  role text not null,                         -- 'user' | 'assistant'
  content text not null,
  citations jsonb,                            -- [{document_id, source_type, source_url, snippet, score}]
  cost_usd numeric(10,4),
  latency_ms integer,
  prompt_version text,
  created_at timestamptz default now()
);

-- =========================================================================
-- demo_users: legacy rate-limit table (Upstash is the real RL going forward).
-- =========================================================================
create table if not exists demo_users (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  ip_address inet,
  industry text,
  location text,
  leads_found integer,
  created_at timestamptz default now()
);
create index if not exists demo_users_email_idx on demo_users (email);
create index if not exists demo_users_ip_idx on demo_users (ip_address);

-- =========================================================================
-- match_lead_documents: pgvector ANN helper for the chat agent.
-- Returns the top-K most similar chunks for a given lead and query embedding.
-- =========================================================================
create or replace function match_lead_documents(
  p_lead_id uuid,
  p_query_embedding vector(1536),
  p_match_count int default 5
)
returns table (
  id uuid,
  source_type text,
  source_url text,
  title text,
  content text,
  similarity float
)
language sql stable
as $$
  select
    ld.id,
    ld.source_type,
    ld.source_url,
    ld.title,
    ld.content,
    1 - (ld.embedding <=> p_query_embedding) as similarity
  from lead_documents ld
  where ld.lead_id = p_lead_id
    and ld.embedding is not null
  order by ld.embedding <=> p_query_embedding
  limit p_match_count;
$$;

-- =========================================================================
-- Row Level Security
-- Service role bypasses RLS; writes happen server-side from the service role.
-- Anon role: read-only on `leads` for the public catalog idea.
-- =========================================================================
alter table leads enable row level security;
alter table lead_documents enable row level security;
alter table searches enable row level security;
alter table search_leads enable row level security;
alter table chat_sessions enable row level security;
alter table chat_messages enable row level security;
alter table demo_users enable row level security;

drop policy if exists "leads readable by anon" on leads;
create policy "leads readable by anon" on leads for select using (true);

-- All other tables: no anon access. Service role bypasses RLS automatically.
