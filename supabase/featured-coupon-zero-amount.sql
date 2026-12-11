-- Run once in Supabase SQL Editor.
-- 100%-off coupon payments succeed in Dodo with total_amount = 0, but the
-- featured_orders amount check (amount_minor > 0) and apply_featured_payment
-- validation (p_amount_minor <= 0) rejected them, so coupon launches never
-- activated. Allow zero-amount orders (signature + product + owner checks in
-- the webhook remain the security boundary).

alter table public.featured_orders
  drop constraint if exists featured_orders_amount_minor_check;

alter table public.featured_orders
  add constraint featured_orders_amount_minor_check
  check (amount_minor >= 0);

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
    or p_amount_minor < 0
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

revoke all on function public.apply_featured_payment(
  text, text, text, text, integer, bigint, text, timestamptz, timestamptz
) from public, anon, authenticated;

grant execute on function public.apply_featured_payment(
  text, text, text, text, integer, bigint, text, timestamptz, timestamptz
) to service_role;
