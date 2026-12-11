-- Run once in Supabase SQL Editor to enable paid and admin-managed featured apps.

alter table public.apps
  add column if not exists featured_source text,
  add column if not exists featured_at timestamptz,
  add column if not exists featured_until timestamptz,
  add column if not exists has_paid_backlink boolean not null default false;

alter table public.apps
  drop constraint if exists apps_featured_source_check;

alter table public.apps
  add constraint apps_featured_source_check
  check (featured_source is null or featured_source in ('paid', 'admin'));

create table if not exists public.featured_orders (
  id uuid primary key default gen_random_uuid(),
  payment_id text not null unique,
  -- Store IDs as text to support either text or UUID app IDs.
  app_id text,
  app_name text not null,
  plan text not null check (plan in ('week', 'month', 'three-months')),
  duration_days integer not null check (duration_days in (7, 30, 90)),
  amount_minor bigint not null check (amount_minor > 0),
  currency text not null check (currency = 'USD'),
  paid_at timestamptz not null,
  starts_at timestamptz not null,
  expires_at timestamptz not null,
  status text not null default 'paid' check (status in ('paid', 'revoked', 'refunded')),
  created_at timestamptz not null default now(),
  constraint featured_orders_plan_duration_check check (
    (plan = 'week' and duration_days = 7) or
    (plan = 'month' and duration_days = 30) or
    (plan = 'three-months' and duration_days = 90)
  )
);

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

create index if not exists idx_featured_orders_paid_at
  on public.featured_orders (paid_at desc);
create index if not exists idx_featured_orders_app_id
  on public.featured_orders (app_id);

alter table public.featured_orders enable row level security;

grant select, update on public.featured_orders to authenticated;
grant all on public.featured_orders to service_role;

drop policy if exists "Admins can read featured orders" on public.featured_orders;
create policy "Admins can read featured orders"
on public.featured_orders
for select
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update featured orders" on public.featured_orders;
create policy "Admins can update featured orders"
on public.featured_orders
for update
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

create or replace function public.apply_featured_payment(
  p_payment_id text,
  p_app_id text,
  p_app_name text,
  p_plan text,
  p_duration_days integer,
  p_amount_minor bigint,
  p_currency text,
  p_paid_at timestamptz,
  p_requested_start timestamptz
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  current_featured_until timestamptz;
  actual_start timestamptz;
begin
  if p_plan not in ('week', 'month', 'three-months')
    or (p_plan = 'week' and p_duration_days <> 7)
    or (p_plan = 'month' and p_duration_days <> 30)
    or (p_plan = 'three-months' and p_duration_days <> 90)
    or p_currency <> 'USD'
    or p_amount_minor <= 0
  then
    raise exception 'Invalid featured payment details';
  end if;

  insert into public.featured_orders (
    payment_id,
    app_id,
    app_name,
    plan,
    duration_days,
    amount_minor,
    currency,
    paid_at,
    starts_at,
    expires_at
  )
  values (
    p_payment_id,
    p_app_id,
    p_app_name,
    p_plan,
    p_duration_days,
    p_amount_minor,
    p_currency,
    p_paid_at,
    p_requested_start,
    p_requested_start + make_interval(days => p_duration_days)
  )
  on conflict (payment_id) do nothing;

  if not found then
    return;
  end if;

  select featured_until
    into current_featured_until
    from public.apps
    where id::text = p_app_id and status = 'published'
    for update;

  if not found then
    raise exception 'Published app not found';
  end if;

  actual_start := greatest(
    p_requested_start,
    coalesce(current_featured_until, p_requested_start)
  );

  update public.featured_orders
    set starts_at = actual_start,
        expires_at = actual_start + make_interval(days => p_duration_days)
    where payment_id = p_payment_id;

  update public.apps
    set editor_choice = true,
        featured_tier = 'featured',
        featured_source = 'paid',
        featured_at = actual_start,
        featured_until = actual_start + make_interval(days => p_duration_days),
        updated_at = now()
    where id::text = p_app_id and status = 'published';
end;
$$;

drop function if exists public.apply_featured_payment(
  text, uuid, text, text, integer, bigint, text, timestamptz, timestamptz
);

revoke all on function public.apply_featured_payment(
  text, text, text, text, integer, bigint, text, timestamptz, timestamptz
) from public, anon, authenticated;

grant execute on function public.apply_featured_payment(
  text, text, text, text, integer, bigint, text, timestamptz, timestamptz
) to service_role;

create or replace function public.set_admin_feature(
  p_app_id text,
  p_duration_days integer
)
returns void
language plpgsql
set search_path = public
as $$
begin
  if p_duration_days not in (7, 30, 90) then
    raise exception 'Invalid featured duration';
  end if;

  update public.apps
    set editor_choice = true,
        featured_tier = 'featured',
        featured_source = 'admin',
        featured_at = now(),
        featured_until = now() + make_interval(days => p_duration_days),
        updated_at = now()
    where id::text = p_app_id and status = 'published';

  if not found then
    raise exception 'Published app not found';
  end if;
end;
$$;

create or replace function public.remove_admin_feature(p_app_id text)
returns void
language plpgsql
set search_path = public
as $$
begin
  update public.apps
    set editor_choice = false,
        featured_tier = null,
        featured_source = null,
        featured_at = null,
        featured_until = null,
        updated_at = now()
    where id::text = p_app_id and status = 'published';

  if not found then
    raise exception 'Published app not found';
  end if;

  update public.featured_orders
    set status = 'revoked'
    where app_id = p_app_id
      and status = 'paid'
      and expires_at > now();
end;
$$;

drop function if exists public.set_admin_feature(uuid, integer);
drop function if exists public.remove_admin_feature(uuid);

revoke all on function public.set_admin_feature(text, integer) from public, anon;
revoke all on function public.remove_admin_feature(text) from public, anon;
grant execute on function public.set_admin_feature(text, integer) to authenticated;
grant execute on function public.remove_admin_feature(text) to authenticated;
