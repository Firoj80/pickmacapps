-- Run in Supabase SQL Editor to let the public catalog read published apps.
-- Draft and archived apps remain hidden by row-level security.

alter table public.apps enable row level security;
grant usage on schema public to anon, authenticated;
grant select on public.apps to anon, authenticated;

drop policy if exists "Public can read published apps" on public.apps;
create policy "Public can read published apps"
  on public.apps
  for select
  to anon, authenticated
  using (status = 'published');
