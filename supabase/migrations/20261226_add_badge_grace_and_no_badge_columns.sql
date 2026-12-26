-- Add 30-day badge grace window and $2 no-badge exemption columns to apps,
-- expand submissions.submission_tier check constraint, and include 'no_badge'
-- in the 3/day repack_free_submission_queue function.
ALTER TABLE public.apps
  ADD COLUMN IF NOT EXISTS badge_grace_until timestamptz NULL,
  ADD COLUMN IF NOT EXISTS no_badge_paid_at timestamptz NULL;

ALTER TABLE public.submissions
  DROP CONSTRAINT IF EXISTS submissions_submission_tier_check;

ALTER TABLE public.submissions
  ADD CONSTRAINT submissions_submission_tier_check
  CHECK (submission_tier = ANY (ARRAY['free'::text, 'no_badge'::text, 'week'::text, 'featured'::text, 'fast_track'::text]));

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
  WHERE submission_tier IN ('free', 'no_badge')
    AND status = 'approved'
    AND scheduled_for::date = v_anchor;

  v_offset := GREATEST(0, LEAST(3, COALESCE(v_approved_today, 0)));

  WITH ordered AS (
    SELECT
      id,
      (v_anchor + (((v_offset + ROW_NUMBER() OVER (ORDER BY scheduled_for ASC NULLS LAST, created_at ASC, id ASC) - 1) / 3)::integer))::timestamptz AS next_slot
    FROM public.submissions
    WHERE submission_tier IN ('free', 'no_badge')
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
