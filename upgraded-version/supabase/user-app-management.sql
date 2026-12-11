-- Run once in Supabase SQL Editor to let signed-in users manage their own
-- app listings (edit / delete) without needing admin access. Admin access
-- remains unchanged via the "Admins can manage apps" policy.

alter table public.apps enable row level security;

drop policy if exists "Users can manage own apps" on public.apps;
create policy "Users can manage own apps"
on public.apps
for update
to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists "Users can delete own apps" on public.apps;
create policy "Users can delete own apps"
on public.apps
for delete
to authenticated
using (user_id = (select auth.uid()));

grant select, insert, update, delete on public.apps to authenticated;
