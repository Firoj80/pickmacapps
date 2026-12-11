-- Run once in Supabase SQL Editor.
-- The editor offers a "Subscription" pricing option, but the original
-- CHECK constraints (schema.sql / missing-tables-migration.sql) only allow
-- free/freemium/paid, so saving a subscription-priced listing fails.
-- Widen both constraints to include 'subscription'.

alter table public.apps
  drop constraint if exists apps_pricing_check;

alter table public.apps
  add constraint apps_pricing_check
  check (pricing in ('free', 'freemium', 'paid', 'subscription'));

alter table public.submissions
  drop constraint if exists submissions_pricing_check;

alter table public.submissions
  add constraint submissions_pricing_check
  check (pricing in ('free', 'freemium', 'paid', 'subscription'));
