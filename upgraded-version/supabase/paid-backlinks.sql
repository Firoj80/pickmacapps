-- Run in Supabase SQL Editor to enable permanent sponsored links for Dodo-paid listings.

alter table public.apps
  add column if not exists has_paid_backlink boolean not null default false;

alter table public.featured_orders
  drop constraint if exists featured_orders_app_id_fkey;

alter table public.featured_orders
  alter column app_id type text using app_id::text;

update public.apps as app
set has_paid_backlink = true
where exists (
  select 1
  from public.featured_orders as featured_order
  where featured_order.app_id = app.id::text
    and featured_order.status in ('paid', 'revoked')
);

create or replace function public.set_paid_feature_backlink()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.app_id is not null and new.status in ('paid', 'revoked') then
    update public.apps
      set has_paid_backlink = true
      where id::text = new.app_id;
  end if;
  return new;
end;
$$;

drop trigger if exists featured_orders_paid_backlink on public.featured_orders;
create trigger featured_orders_paid_backlink
after insert or update of status on public.featured_orders
for each row execute function public.set_paid_feature_backlink();
