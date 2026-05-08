-- LeadFinder: auth + per-user data
-- Apply via Supabase Dashboard SQL editor or `psql $SUPABASE_DB_URL -f this-file`
-- Adds:
--   * profiles table (mirror of auth.users for app-level data)
--   * trigger that auto-creates a profile when a user signs up
--   * saved_leads table (user-scoped)
--   * user_id column on existing searches (nullable for legacy rows)
--   * RLS policies so each user only sees their own rows

-- =========================================================================
-- profiles: 1:1 with auth.users. Auto-populated via trigger below.
-- =========================================================================
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', null));
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users for each row execute procedure handle_new_user();

-- =========================================================================
-- saved_leads: user-scoped favorites/bookmarks of leads.
-- =========================================================================
create table if not exists saved_leads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lead_id uuid not null references leads(id) on delete cascade,
  notes text,
  created_at timestamptz default now(),
  unique (user_id, lead_id)
);

create index if not exists saved_leads_user_idx on saved_leads (user_id);

-- =========================================================================
-- searches: tie existing rows to authenticated users where possible.
-- Nullable so legacy demo rows (and anonymous demo flows) keep working.
-- =========================================================================
alter table searches add column if not exists user_id uuid references auth.users(id) on delete set null;
create index if not exists searches_user_idx on searches (user_id);

-- =========================================================================
-- Row Level Security
-- =========================================================================
alter table profiles enable row level security;
alter table saved_leads enable row level security;

drop policy if exists "users read own profile" on profiles;
create policy "users read own profile" on profiles
  for select using (auth.uid() = id);

drop policy if exists "users update own profile" on profiles;
create policy "users update own profile" on profiles
  for update using (auth.uid() = id);

drop policy if exists "users read own saved leads" on saved_leads;
create policy "users read own saved leads" on saved_leads
  for select using (auth.uid() = user_id);

drop policy if exists "users insert own saved leads" on saved_leads;
create policy "users insert own saved leads" on saved_leads
  for insert with check (auth.uid() = user_id);

drop policy if exists "users delete own saved leads" on saved_leads;
create policy "users delete own saved leads" on saved_leads
  for delete using (auth.uid() = user_id);
