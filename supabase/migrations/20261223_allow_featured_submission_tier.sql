-- Allow 'featured' as a direct submission tier alongside 'free' and 'fast_track'
-- DO NOT APPLY YET until explicitly requested.

ALTER TABLE public.submissions
  DROP CONSTRAINT IF EXISTS submissions_submission_tier_check;

ALTER TABLE public.submissions
  ADD CONSTRAINT submissions_submission_tier_check
  CHECK (submission_tier IN ('free', 'fast_track', 'featured'));

-- Index to efficiently find featured/fast-track submissions and apps
CREATE INDEX IF NOT EXISTS idx_submissions_tier_status
  ON public.submissions (submission_tier, status);

CREATE INDEX IF NOT EXISTS idx_apps_tier_ranking
  ON public.apps (editor_choice DESC, is_fast_track DESC, created_at DESC)
  WHERE status = 'published';
