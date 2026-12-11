-- Claim Your App: let users claim ownership of apps listed by admin / the old website.
-- Run once in the Supabase SQL Editor. Safe to re-run (if not exists / drop policy if exists).
--
-- After running this, existing apps start with user_id = null (unclaimed). When an admin
-- approves a claim, apps.user_id is set to the claiming user and the app appears in their
-- launch picker / dashboard claimed-apps list.

create extension if not exists "pgcrypto";

-- 1. Ownership column on apps ---------------------------------------------------
alter table public.apps
  add column if not exists user_id uuid references auth.users(id) on delete set null;

create index if not exists idx_apps_user_id on public.apps (user_id);
create index if not exists idx_apps_unclaimed
  on public.apps (status, created_at desc)
  where user_id is null;

-- Owners can update their own claimed apps (admins already have a manage-all policy
-- from admin-app-management.sql). Read stays public for published apps.
drop policy if exists "Owners can update own apps" on public.apps;
create policy "Owners can update own apps"
on public.apps
for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

-- 2. Claim requests -------------------------------------------------------------
-- app_id is text to match apps.id::text, consistent with featured_orders.app_id.
create table if not exists public.app_claims (
  id uuid primary key default gen_random_uuid(),
  app_id text not null,
  user_id uuid references auth.users(id) on delete set null,
  claim_url text not null,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,
  admin_notes text
);

create index if not exists idx_app_claims_app_id on public.app_claims (app_id);
create index if not exists idx_app_claims_user_id on public.app_claims (user_id);
create index if not exists idx_app_claims_status_created
  on public.app_claims (status, created_at desc);

-- Only one open claim per app at a time (prevents duplicate pending claims / races).
create unique index if not exists idx_app_claims_one_pending_per_app
  on public.app_claims (app_id)
  where status = 'pending';

alter table public.app_claims enable row level security;

grant select, insert, update, delete on public.app_claims to authenticated;
grant all on public.app_claims to service_role;

-- Users can create and read their own claims.
drop policy if exists "Users can insert own claims" on public.app_claims;
create policy "Users can insert own claims"
on public.app_claims
for insert
to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists "Users can read own claims" on public.app_claims;
create policy "Users can read own claims"
on public.app_claims
for select
to authenticated
using (user_id = (select auth.uid()));

-- Admins (trusted app_metadata role, same pattern as featured-launch.sql) manage all claims.
drop policy if exists "Admins can read claims" on public.app_claims;
create policy "Admins can read claims"
on public.app_claims
for select
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update claims" on public.app_claims;
create policy "Admins can update claims"
on public.app_claims
for update
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete claims" on public.app_claims;
create policy "Admins can delete claims"
on public.app_claims
for delete
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
