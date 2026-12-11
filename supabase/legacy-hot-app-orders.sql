create table if not exists public.legacy_hot_app_orders (
  id uuid primary key default gen_random_uuid(),
  payment_id text not null unique,
  product_id text not null,
  app_id text,
  app_name text,
  duration_days integer not null check (duration_days = 30),
  amount_minor bigint not null check (amount_minor > 0),
  currency text not null check (currency = 'USD'),
  paid_at timestamptz not null,
  status text not null default 'paid' check (status in ('paid', 'refunded')),
  created_at timestamptz not null default now()
);

alter table public.legacy_hot_app_orders enable row level security;

grant select on public.legacy_hot_app_orders to authenticated;
grant all on public.legacy_hot_app_orders to service_role;

drop policy if exists "Admins can read legacy Hot Apps orders"
  on public.legacy_hot_app_orders;
create policy "Admins can read legacy Hot Apps orders"
on public.legacy_hot_app_orders
for select
to authenticated
using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

insert into public.legacy_hot_app_orders (
  payment_id,
  product_id,
  app_id,
  app_name,
  duration_days,
  amount_minor,
  currency,
  paid_at,
  status
)
values (
  'pay_0NtOqGb65TULMTlMHjRPm',
  'pdt_0NqwZzU81dGkqFUIO2Osr',
  null,
  null,
  30,
  575,
  'USD',
  '2026-12-05T03:46:05.942570Z',
  'paid'
)
on conflict (payment_id) do nothing;
