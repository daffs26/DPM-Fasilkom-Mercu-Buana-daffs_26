-- ==============================================================================
-- AUDITMAWA DPM FASILKOM UNIVERSITAS MERCU BUANA
-- MIGRATION 04: SERVER-SIDE RATE LIMITER (ANTI BRUTE-FORCE & ANTI SPAM)
-- ==============================================================================

-- 1. Tabel log event rate limit (terkunci penuh oleh RLS, hanya via SECURITY DEFINER)
CREATE TABLE IF NOT EXISTS public.rate_limit_events (
  id BIGSERIAL PRIMARY KEY,
  action TEXT NOT NULL,
  key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_rate_limit_events_lookup
  ON public.rate_limit_events (action, key, created_at DESC);

ALTER TABLE public.rate_limit_events ENABLE ROW LEVEL SECURITY;

-- Tidak ada policy SELECT/INSERT/UPDATE/DELETE untuk anon/authenticated
-- sehingga publik tidak bisa membaca atau menghapus riwayat rate limit.

-- 2. Fungsi internal penegak sliding-window rate limit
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
  -- Bersihkan log lama (> 24 jam) agar tabel tetap ringan
  DELETE FROM public.rate_limit_events
  WHERE created_at < now() - INTERVAL '24 hours';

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

-- 3. RPC publik untuk cek rate limit auth (login: 5/5 menit, register: 3/10 menit, reset: 5/10 menit)
CREATE OR REPLACE FUNCTION public.check_auth_rate_limit(
  p_action TEXT,
  p_identifier TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_action TEXT := lower(trim(COALESCE(p_action, 'login')));
  v_key TEXT := lower(trim(COALESCE(p_identifier, 'anonymous')));
BEGIN
  IF v_action = 'login' THEN
    RETURN public.enforce_rate_limit('auth:login', v_key, 5, 300);
  ELSIF v_action = 'register' THEN
    RETURN public.enforce_rate_limit('auth:register', v_key, 3, 600);
  ELSIF v_action = 'reset' THEN
    RETURN public.enforce_rate_limit('auth:reset', v_key, 5, 600);
  END IF;

  RETURN public.enforce_rate_limit('auth:other', v_key, 10, 300);
END;
$$;

GRANT EXECUTE ON FUNCTION public.check_auth_rate_limit(TEXT, TEXT) TO anon, authenticated;

-- 4. Perketat verify_reset_identity dengan rate limit server-side (5 percobaan / 10 menit per NIM/Email)
CREATE OR REPLACE FUNCTION public.verify_reset_identity(
  p_nim TEXT,
  p_email TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
  v_clean_nim TEXT := trim(p_nim);
  v_clean_email TEXT := lower(trim(p_email));
  v_rl JSONB;
  v_profile RECORD;
BEGIN
  v_rl := public.enforce_rate_limit('auth:verify_reset', v_clean_nim || '|' || v_clean_email, 5, 600);
  IF NOT COALESCE((v_rl ->> 'allowed')::BOOLEAN, true) THEN
    RETURN jsonb_build_object(
      'success', false,
      'rateLimited', true,
      'retry_after_seconds', (v_rl ->> 'retry_after_seconds')::INTEGER,
      'message', 'Terlalu banyak percobaan verifikasi. Coba lagi dalam beberapa menit.'
    );
  END IF;

  SELECT p.id, p.name, p.nim, p.email, p.role, p.status, p.rejection_reason
  INTO v_profile
  FROM public.profiles p
  WHERE trim(p.nim) = v_clean_nim
    AND (
      lower(trim(COALESCE(p.email, ''))) = v_clean_email
      OR EXISTS (
        SELECT 1 FROM auth.users u
        WHERE u.id = p.id AND lower(trim(u.email)) = v_clean_email
      )
    );

  IF v_profile IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Kombinasi NIM dan Alamat Gmail tidak cocok dengan data pengurus terdaftar.'
    );
  END IF;

  IF v_profile.status = 'rejected' THEN
    RETURN jsonb_build_object(
      'success', false,
      'status', 'rejected',
      'message', 'Akun pengurus ini telah ditolak oleh Pimpinan DPM. Alasan: ' || COALESCE(v_profile.rejection_reason, 'Tidak memenuhi kriteria.')
    );
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'id', v_profile.id,
    'name', v_profile.name,
    'nim', v_profile.nim,
    'email', v_clean_email,
    'role', v_profile.role,
    'status', v_profile.status
  );
END;
$$;

-- 5. Perketat reset_member_password dengan rate limit server-side (5 percobaan / 10 menit per NIM/Email)
CREATE OR REPLACE FUNCTION public.reset_member_password(
  p_nim TEXT,
  p_email TEXT,
  p_new_password TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
  v_clean_nim TEXT := trim(p_nim);
  v_clean_email TEXT := lower(trim(p_email));
  v_rl JSONB;
  v_user_id UUID;
  v_encrypted_pw TEXT;
BEGIN
  v_rl := public.enforce_rate_limit('auth:reset_password', v_clean_nim || '|' || v_clean_email, 5, 600);
  IF NOT COALESCE((v_rl ->> 'allowed')::BOOLEAN, true) THEN
    RETURN jsonb_build_object(
      'success', false,
      'rateLimited', true,
      'retry_after_seconds', (v_rl ->> 'retry_after_seconds')::INTEGER,
      'message', 'Terlalu banyak percobaan reset kata sandi. Coba lagi dalam beberapa menit.'
    );
  END IF;

  IF length(p_new_password) < 6 THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Kata sandi baru minimal harus 6 karakter.'
    );
  END IF;

  SELECT id INTO v_user_id
  FROM public.profiles
  WHERE trim(nim) = v_clean_nim
    AND (
      lower(trim(COALESCE(email, ''))) = v_clean_email
      OR EXISTS (
        SELECT 1 FROM auth.users u
        WHERE u.id = profiles.id AND lower(trim(u.email)) = v_clean_email
      )
    );

  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Verifikasi gagal. Data NIM dan Alamat Gmail tidak ditemukan dalam sistem.'
    );
  END IF;

  v_encrypted_pw := extensions.crypt(p_new_password, extensions.gen_salt('bf'));

  UPDATE auth.users
  SET
    encrypted_password = v_encrypted_pw,
    updated_at = now()
  WHERE id = v_user_id;

  UPDATE public.profiles
  SET
    email = v_clean_email,
    updated_at = now()
  WHERE id = v_user_id;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Kata sandi Anda berhasil diperbarui. Silakan masuk menggunakan sandi baru.'
  );
END;
$$;
