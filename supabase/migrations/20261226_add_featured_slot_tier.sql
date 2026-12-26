-- Distinguish Weekly Featured (homepage sidebar, 3-slot cap) from Monthly
-- Featured (hero 3-card thumbnail + /apps + app pages + blog posts, 3-slot cap)
-- without altering existing featured_tier ('featured' | 'article' | null).
ALTER TABLE public.apps
  ADD COLUMN IF NOT EXISTS featured_slot_tier text NULL;

CREATE OR REPLACE FUNCTION public.apply_featured_payment(
  p_payment_id text,
  p_app_id text,
  p_app_name text,
  p_plan text,
  p_duration_days integer,
  p_amount_minor bigint,
  p_currency text,
  p_paid_at timestamp with time zone,
  p_requested_start timestamp with time zone
)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  current_featured_until timestamptz;
  actual_start timestamptz;
  v_slot_tier text;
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

  v_slot_tier := case when p_plan = 'week' then 'week' else 'month' end;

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
        featured_slot_tier = v_slot_tier,
        featured_source = 'paid',
        featured_at = actual_start,
        featured_until = actual_start + make_interval(days => p_duration_days),
        badge_grace_until = NULL,
        badge_status = 'exempt',
        updated_at = now()
    where id::text = p_app_id and status = 'published';
end;
$function$;
