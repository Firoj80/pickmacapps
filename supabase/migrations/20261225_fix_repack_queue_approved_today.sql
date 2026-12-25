-- Count already-approved free submissions for the anchor day (UTC) so repacking
-- never pulls future queued apps backward into a day that is already full (3/day).
CREATE OR REPLACE FUNCTION public.repack_free_submission_queue(p_start_date date DEFAULT '2026-12-25'::date)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_anchor date := GREATEST(p_start_date, CURRENT_DATE);
  v_approved_today integer := 0;
  v_offset integer := 0;
  v_updated integer := 0;
BEGIN
  SELECT COUNT(*)
    INTO v_approved_today
  FROM public.submissions
  WHERE submission_tier = 'free'
    AND status = 'approved'
    AND scheduled_for::date = v_anchor;

  v_offset := GREATEST(0, LEAST(3, COALESCE(v_approved_today, 0)));

  WITH ordered AS (
    SELECT
      id,
      (v_anchor + (((v_offset + ROW_NUMBER() OVER (ORDER BY scheduled_for ASC NULLS LAST, created_at ASC, id ASC) - 1) / 3)::integer))::timestamptz AS next_slot
    FROM public.submissions
    WHERE submission_tier = 'free'
      AND status IN ('pending', 'scheduled')
      AND (scheduled_for IS NULL OR scheduled_for::date >= v_anchor)
  )
  UPDATE public.submissions s
  SET
    scheduled_for = o.next_slot,
    updated_at = NOW()
  FROM ordered o
  WHERE s.id = o.id
    AND s.scheduled_for IS DISTINCT FROM o.next_slot;

  GET DIAGNOSTICS v_updated = ROW_COUNT;
  RETURN v_updated;
END;
$function$;
