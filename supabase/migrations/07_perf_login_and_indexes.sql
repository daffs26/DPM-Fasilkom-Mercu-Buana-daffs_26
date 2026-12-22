-- ==============================================================================
-- AUDITMAWA DPM FASILKOM UNIVERSITAS MERCU BUANA
-- MIGRATION 07: OPTIMASI PERFORMA LOGIN, INDEX PROFILES & CLEANUP RATE LIMIT
-- ==============================================================================

-- 1. Index case-insensitive untuk lookup username saat login non-email
CREATE INDEX IF NOT EXISTS profiles_username_lower_idx
  ON public.profiles (lower(username))
  WHERE username IS NOT NULL AND username != '';

-- 2. Index waktu untuk pembersihan log rate limit lama tanpa full table scan
CREATE INDEX IF NOT EXISTS idx_rate_limit_events_created_at
  ON public.rate_limit_events (created_at);

-- 3. Optimasi enforce_rate_limit: jalankan DELETE cleanup secara probabilistik (~2%)
--    agar tidak melakukan full-range DELETE di setiap percobaan login.
CREATE OR REPLACE FUNCTION public.enforce_rate_limit(
  p_action TEXT,
  p_key TEXT,
  p_max_hits INTEGER,
  p_window_seconds INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean_action TEXT := lower(trim(COALESCE(p_action, 'unknown')));
  v_clean_key TEXT := lower(trim(COALESCE(p_key, 'anonymous')));
  v_window_start TIMESTAMPTZ := now() - make_interval(secs => GREATEST(1, p_window_seconds));
  v_hit_count INTEGER := 0;
  v_oldest_hit TIMESTAMPTZ;
  v_retry_after INTEGER := 0;
BEGIN
  IF random() < 0.02 THEN
    DELETE FROM public.rate_limit_events
    WHERE created_at < now() - INTERVAL '24 hours';
  END IF;

  SELECT count(*), min(created_at)
  INTO v_hit_count, v_oldest_hit
  FROM public.rate_limit_events
  WHERE action = v_clean_action
    AND key = v_clean_key
    AND created_at >= v_window_start;

  IF v_hit_count >= p_max_hits THEN
    v_retry_after := GREATEST(
      1,
      CEIL(EXTRACT(EPOCH FROM ((v_oldest_hit + make_interval(secs => p_window_seconds)) - now())))::INTEGER
    );
    RETURN jsonb_build_object(
      'allowed', false,
      'remaining', 0,
      'retry_after_seconds', v_retry_after
    );
  END IF;

  INSERT INTO public.rate_limit_events (action, key)
  VALUES (v_clean_action, v_clean_key);

  RETURN jsonb_build_object(
    'allowed', true,
    'remaining', GREATEST(0, p_max_hits - (v_hit_count + 1)),
    'retry_after_seconds', 0
  );
END;
$$;
