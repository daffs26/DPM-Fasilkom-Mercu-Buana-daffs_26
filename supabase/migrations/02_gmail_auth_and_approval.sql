-- ==============================================================================
-- AUDITMAWA DPM FASILKOM UNIVERSITAS MERCU BUANA
-- MIGRATION 02: GMAIL-BASED AUTHENTICATION & LEADERSHIP APPROVAL WORKFLOW
-- ==============================================================================

-- 1. PASTIKAN EXTENSI KRIPTOGRAFI TERSEDIA
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 2. PENAMBAHAN KOLOM EMAIL & REJECTION REASON PADA TABEL PROFILES
-- ==============================================================================
DO $$ 
BEGIN
  -- Kolom email (Gmail resmi pengurus)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'email'
  ) THEN
    ALTER TABLE public.profiles ADD COLUMN email TEXT;
  END IF;

  -- Kolom rejection_reason (alasan penolakan jika ditolak oleh Pimpinan)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'rejection_reason'
  ) THEN
    ALTER TABLE public.profiles ADD COLUMN rejection_reason TEXT;
  END IF;

  -- Kolom ticket_number (opsional untuk pelacakan mandiri)
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' AND table_name = 'profiles' AND column_name = 'ticket_number'
  ) THEN
    ALTER TABLE public.profiles ADD COLUMN ticket_number TEXT;
  END IF;
END $$;

-- Pastikan default status akun baru adalah 'pending'
ALTER TABLE public.profiles ALTER COLUMN status SET DEFAULT 'pending';

-- Index unik untuk pencarian cepat dan pencegahan duplikasi email (case-insensitive)
CREATE UNIQUE INDEX IF NOT EXISTS profiles_email_lower_idx 
ON public.profiles (lower(email)) 
WHERE email IS NOT NULL AND email != '';

-- Index unik untuk NIM
CREATE UNIQUE INDEX IF NOT EXISTS profiles_nim_idx 
ON public.profiles (nim) 
WHERE nim IS NOT NULL;

-- ==============================================================================
-- 3. SINKRONISASI DATA EMAIL LAMA DARI AUTH.USERS KE PUBLIC.PROFILES
-- ==============================================================================
UPDATE public.profiles p
SET email = u.email
FROM auth.users u
WHERE p.id = u.id AND (p.email IS NULL OR p.email = '');

-- ==============================================================================
-- 4. RPC: RESOLVE LOGIN IDENTIFIER (Mendukung Gmail, NIM, dan Akun Demo)
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.resolve_login_identifier(p_identifier TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_clean TEXT := lower(trim(p_identifier));
  v_raw_nim TEXT := trim(p_identifier);
  v_profile RECORD;
  v_auth_email TEXT;
BEGIN
  -- 1. Cari profil berdasarkan Email, NIM, atau Username
  SELECT p.* INTO v_profile
  FROM public.profiles p
  WHERE lower(p.email) = v_clean 
     OR p.nim = v_raw_nim 
     OR lower(p.username) = v_clean
  LIMIT 1;

  IF FOUND THEN
    -- Ambil email akun resmi dari auth.users
    SELECT email INTO v_auth_email 
    FROM auth.users 
    WHERE id = v_profile.id;

    -- Fallback ke profil email atau format virtual jika auth email kosong
    IF v_auth_email IS NULL THEN
      v_auth_email := COALESCE(v_profile.email, lower(v_profile.username) || '.auditmawa@gmail.com');
    END IF;

    RETURN jsonb_build_object(
      'found', true,
      'email', v_auth_email,
      'username', v_profile.username,
      'name', v_profile.name,
      'nim', v_profile.nim,
      'role', v_profile.role,
      'status', v_profile.status
    );
  END IF;

  -- 2. Jika tidak ada di profiles, cek langsung ke auth.users jika berupa email
  IF v_clean LIKE '%@%' THEN
    SELECT email INTO v_auth_email 
    FROM auth.users 
    WHERE lower(email) = v_clean 
    LIMIT 1;

    IF FOUND THEN
      RETURN jsonb_build_object(
        'found', true,
        'email', v_auth_email,
        'status', 'approved'
      );
    END IF;
  END IF;

  RETURN jsonb_build_object('found', false);
END;
$$;

-- ==============================================================================
-- 5. RPC: CEK KETERSEDIAAN IDENTITAS REGISTRASI (REAL-TIME AVAILABILITY)
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.check_registration_status(p_identifier TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_clean TEXT := lower(trim(p_identifier));
  v_raw_nim TEXT := trim(p_identifier);
  v_found BOOLEAN := false;
BEGIN
  -- Cek kecocokan di public.profiles
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE lower(email) = v_clean 
       OR nim = v_raw_nim 
       OR lower(username) = v_clean
  ) INTO v_found;

  -- Jika belum ditemukan dan input berupa email, periksa juga di auth.users
  IF NOT v_found AND v_clean LIKE '%@%' THEN
    SELECT EXISTS (
      SELECT 1 FROM auth.users
      WHERE lower(email) = v_clean
    ) INTO v_found;
  END IF;

  RETURN jsonb_build_object('found', v_found);
END;
$$;

-- ==============================================================================
-- 6. RPC: PENDAFTARAN AKUN PENGURUS BERBASIS GMAIL (BYPASS RATE LIMIT SUPABASE)
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.register_member(
  p_name TEXT,
  p_nim TEXT,
  p_ormawa_id TEXT DEFAULT 'dpm',
  p_role TEXT DEFAULT 'anggota',
  p_username TEXT DEFAULT NULL,
  p_password TEXT DEFAULT NULL,
  p_email TEXT DEFAULT NULL,
  p_security_token TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
  v_clean_email TEXT;
  v_clean_nim TEXT := trim(p_nim);
  v_clean_name TEXT := trim(p_name);
  v_clean_role TEXT := lower(trim(p_role));
  v_clean_user TEXT;
  v_user_id UUID;
  v_encrypted_pw TEXT;
BEGIN
  -- 1. Normalisasi Email dan Username
  IF p_email IS NOT NULL AND trim(p_email) != '' THEN
    v_clean_email := lower(trim(p_email));
  ELSIF p_username IS NOT NULL AND p_username LIKE '%@%' THEN
    v_clean_email := lower(trim(p_username));
  ELSE
    v_clean_email := lower(trim(p_username)) || '@gmail.com';
  END IF;

  -- Validasi Format Gmail
  IF v_clean_email NOT LIKE '%@gmail.com' THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Pendaftaran wajib menggunakan alamat Gmail resmi (@gmail.com).'
    );
  END IF;

  IF v_clean_email LIKE '%+%' THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Alamat Gmail tidak boleh menggunakan tanda plus (+).'
    );
  END IF;

  -- Buat username otomatis dari bagian depan Gmail jika tidak diberikan
  IF p_username IS NOT NULL AND NOT p_username LIKE '%@%' AND trim(p_username) != '' THEN
    v_clean_user := lower(trim(p_username));
  ELSE
    v_clean_user := split_part(v_clean_email, '@', 1);
  END IF;

  -- Normalisasi Role
  IF v_clean_role = 'sekre' THEN
    v_clean_role := 'sekretaris';
  END IF;

  -- 2. Validasi Keunikan Gmail di profiles & auth.users
  IF EXISTS (SELECT 1 FROM public.profiles WHERE lower(email) = v_clean_email) OR
     EXISTS (SELECT 1 FROM auth.users WHERE lower(email) = v_clean_email) THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Alamat Gmail "' || v_clean_email || '" sudah terdaftar pada akun lain.'
    );
  END IF;

  -- 3. Validasi Keunikan NIM
  IF EXISTS (SELECT 1 FROM public.profiles WHERE nim = v_clean_nim) THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'NIM ' || v_clean_nim || ' sudah digunakan pada akun lain. 1 NIM hanya berlaku untuk 1 akun.'
    );
  END IF;

  -- 4. Siapkan UUID & Password Terenkripsi
  v_user_id := gen_random_uuid();
  v_encrypted_pw := extensions.crypt(p_password, extensions.gen_salt('bf'));

  -- 5. Masukkan langsung ke auth.users (Auto-Confirm & Bypass Email Rate Limit)
  INSERT INTO auth.users (
    id,
    instance_id,
    aud,
    role,
    email,
    encrypted_password,
    email_confirmed_at,
    last_sign_in_at,
    raw_app_meta_data,
    raw_user_meta_data,
    created_at,
    updated_at,
    confirmation_token,
    recovery_token,
    email_change_token_new,
    email_change_token_current,
    email_change,
    phone_change,
    phone_change_token
  ) VALUES (
    v_user_id,
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    v_clean_email,
    v_encrypted_pw,
    now(),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object(
      'name', v_clean_name,
      'nim', v_clean_nim,
      'gmail', v_clean_email,
      'username', v_clean_user,
      'role', v_clean_role,
      'ormawa_id', 'dpm'
    ),
    now(),
    now(),
    '',
    '',
    '',
    '',
    '',
    '',
    ''
  );

  -- 6. Masukkan Identitas ke auth.identities
  INSERT INTO auth.identities (
    id,
    user_id,
    provider_id,
    identity_data,
    provider,
    last_sign_in_at,
    created_at,
    updated_at
  ) VALUES (
    gen_random_uuid(),
    v_user_id,
    v_user_id::text,
    jsonb_build_object('sub', v_user_id::text, 'email', v_clean_email),
    'email',
    now(),
    now(),
    now()
  );

  -- 7. Masukkan Profil ke public.profiles dengan Status PENDING
  INSERT INTO public.profiles (
    id,
    username,
    email,
    nim,
    name,
    ormawa_id,
    role,
    status,
    created_at,
    updated_at
  ) VALUES (
    v_user_id,
    v_clean_user,
    v_clean_email,
    v_clean_nim,
    v_clean_name,
    'dpm',
    v_clean_role,
    'pending',
    now(),
    now()
  );

  RETURN jsonb_build_object(
    'success', true,
    'status', 'pending',
    'message', 'Pendaftaran akun berhasil diajukan. Akun Anda saat ini berada dalam antrean persetujuan Pimpinan DPM FASILKOM.',
    'user_id', v_user_id,
    'email', v_clean_email
  );
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object(
    'success', false,
    'message', 'Gagal memproses pendaftaran: ' || SQLERRM
  );
END;
$$;

-- ==============================================================================
-- 7. RPC: PERSETUJUAN & PENOLAKAN AKUN OLEH PIMPINAN DPM
-- ==============================================================================

-- Fungsi Approve Pengurus
CREATE OR REPLACE FUNCTION public.approve_member(
  p_user_id UUID,
  p_assigned_role TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_role TEXT;
BEGIN
  IF p_assigned_role IS NOT NULL AND trim(p_assigned_role) != '' THEN
    v_role := lower(trim(p_assigned_role));
    IF v_role = 'sekre' THEN v_role := 'sekretaris'; END IF;
    
    UPDATE public.profiles
    SET status = 'approved', role = v_role, updated_at = now()
    WHERE id = p_user_id;
  ELSE
    UPDATE public.profiles
    SET status = 'approved', updated_at = now()
    WHERE id = p_user_id;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Akun pengurus berhasil disetujui dan diaktifkan.'
  );
END;
$$;

-- Fungsi Reject Pengurus
CREATE OR REPLACE FUNCTION public.reject_member(
  p_user_id UUID,
  p_reason TEXT DEFAULT 'Tidak memenuhi syarat keanggotaan DPM'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  UPDATE public.profiles
  SET status = 'rejected', rejection_reason = p_reason, updated_at = now()
  WHERE id = p_user_id;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Pengajuan akun telah ditolak.'
  );
END;
$$;
