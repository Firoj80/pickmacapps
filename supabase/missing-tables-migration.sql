-- PickMacApps Missing Tables & Columns Migration
-- Run in Supabase SQL Editor.
-- Adds profiles, submissions, mcp_tokens tables plus missing app columns and RLS policies.

-- ---------------------------------------------------------------------------
-- 1. profiles table (referenced by dashboard, settings, submit, onboarding)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  name text,
  headline text,
  x_handle text,
  website text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

grant select on public.profiles to authenticated;

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile" on public.profiles
  for select to authenticated
  using (id = auth.uid());

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ---------------------------------------------------------------------------
-- 2. submissions table (referenced by submit, dashboard, admin APIs)
-- ---------------------------------------------------------------------------
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  app_name text not null,
  website text not null,
  tagline text not null default '',
  description text not null default '',
  category text not null default 'productivity',
  category_name text not null default 'Productivity',
  pricing text not null check (pricing in ('free', 'freemium', 'paid')) default 'free',
  icon text not null default '/site-favicon.svg',
  demo text not null default '',
  plan text not null default 'free',
  tier text not null default 'free',
  status text not null check (status in ('draft', 'pending', 'awaiting_payment', 'approved', 'rejected', 'published')) default 'draft',
  email text,
  badge_ok boolean not null default false,
  deal_offer text,
  dashboard_token text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.submissions enable row level security;

grant select, insert, update, delete on public.submissions to authenticated;

drop policy if exists "Users can read own submissions" on public.submissions;
create policy "Users can read own submissions" on public.submissions
  for select to authenticated
  using (
    user_id = auth.uid()
    or (user_id is null and lower(email) = lower(auth.jwt() ->> 'email'))
  );

drop policy if exists "Users can insert own submissions" on public.submissions;
create policy "Users can insert own submissions" on public.submissions
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Users can update own submissions" on public.submissions;
create policy "Users can update own submissions" on public.submissions
  for update to authenticated
  using (
    user_id = auth.uid()
    or (user_id is null and lower(email) = lower(auth.jwt() ->> 'email'))
  )
  with check (user_id = auth.uid());

drop policy if exists "Users can delete own submissions" on public.submissions;
create policy "Users can delete own submissions" on public.submissions
  for delete to authenticated
  using (
    user_id = auth.uid()
    or (user_id is null and lower(email) = lower(auth.jwt() ->> 'email'))
  );

-- ---------------------------------------------------------------------------
-- 3. mcp_tokens table (referenced by dashboard, submit)
-- ---------------------------------------------------------------------------
create table if not exists public.mcp_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  token text unique not null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);

alter table public.mcp_tokens enable row level security;

grant select, insert, update, delete on public.mcp_tokens to authenticated;

drop policy if exists "Users can manage own MCP tokens" on public.mcp_tokens;
create policy "Users can manage own MCP tokens" on public.mcp_tokens
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 4. Missing apps columns (referenced by app detail page, catalog)
-- ---------------------------------------------------------------------------
alter table public.apps
  add column if not exists check_badge boolean not null default false,
  add column if not exists youtube_url text,
  add column if not exists mac_app_store_url text,
  add column if not exists trial_duration text,
  add column if not exists trial_url text,
  add column if not exists notarized boolean not null default false,
  add column if not exists social_links jsonb not null default '{}'::jsonb,
  add column if not exists deal_code text,
  add column if not exists deal_ends_at timestamptz;

-- ---------------------------------------------------------------------------
-- 5. Indexes
-- ---------------------------------------------------------------------------
create index if not exists idx_submissions_user_id on public.submissions(user_id);
create index if not exists idx_submissions_status on public.submissions(status);
create index if not exists idx_submissions_email on public.submissions(email);
create index if not exists idx_mcp_tokens_user_id on public.mcp_tokens(user_id);
create index if not exists idx_mcp_tokens_revoked on public.mcp_tokens(revoked_at);
