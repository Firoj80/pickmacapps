-- Run once in Supabase SQL Editor to enable the admin dashboard's app and
-- submission management actions. Admin access is based on trusted app_metadata.

alter table public.apps enable row level security;
alter table public.submissions enable row level security;

grant select, insert, update, delete on public.apps to authenticated;
grant select, insert, update, delete on public.submissions to authenticated;

drop policy if exists "Admins can manage apps" on public.apps;
create policy "Admins can manage apps"
on public.apps
for all
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can read submissions" on public.submissions;
create policy "Admins can read submissions"
on public.submissions
for select
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update submissions" on public.submissions;
create policy "Admins can update submissions"
on public.submissions
for update
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Users can read own submissions" on public.submissions;
create policy "Users can read own submissions"
on public.submissions
for select
to authenticated
using (
  user_id = (select auth.uid())
  or (
    user_id is null
    and lower(email) = lower((select auth.jwt() ->> 'email'))
  )
);

drop policy if exists "Users can insert own submissions" on public.submissions;
create policy "Users can insert own submissions"
on public.submissions
for insert
to authenticated
with check (user_id = (select auth.uid()));

drop policy if exists "Users can update own submissions" on public.submissions;
create policy "Users can update own submissions"
on public.submissions
for update
to authenticated
using (
  user_id = (select auth.uid())
  or (
    user_id is null
    and lower(email) = lower((select auth.jwt() ->> 'email'))
  )
)
with check (user_id = (select auth.uid()));

drop policy if exists "Users can delete own submissions" on public.submissions;
create policy "Users can delete own submissions"
on public.submissions
for delete
to authenticated
using (
  user_id = (select auth.uid())
  or (
    user_id is null
    and lower(email) = lower((select auth.jwt() ->> 'email'))
  )
);
