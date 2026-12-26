-- Ensure admin-featured apps also record featured_slot_tier ('week' for 7d,
-- 'month' for 30d/90d) and permanent badge exemption.
CREATE OR REPLACE FUNCTION public.set_admin_feature(p_app_id text, p_duration_days integer)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  if p_duration_days not in (7, 30, 90) then
    raise exception 'Invalid featured duration';
  end if;

  update public.apps
    set editor_choice = true,
        featured_tier = 'featured',
        featured_slot_tier = case when p_duration_days = 7 then 'week' else 'month' end,
        featured_source = 'admin',
        featured_at = now(),
        featured_until = now() + make_interval(days => p_duration_days),
        badge_grace_until = NULL,
        badge_status = 'exempt',
        updated_at = now()
    where id::text = p_app_id and status = 'published';

  if not found then
    raise exception 'Published app not found';
  end if;
end;
$function$;
