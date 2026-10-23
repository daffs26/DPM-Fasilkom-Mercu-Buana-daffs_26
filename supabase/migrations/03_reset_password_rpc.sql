-- ==============================================================================
-- AUDITMAWA DPM FASILKOM UNIVERSITAS MERCU BUANA
-- MIGRATION 03: SELF-SERVICE FORGOT PASSWORD & PASSWORD RESET RPC
-- ==============================================================================

-- 1. FUNGSI VERIFIKASI IDENTITAS PENGURUS BERDASARKAN NIM & ALAMAT GMAIL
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
  v_profile RECORD;
BEGIN
  -- Cari profil pengurus yang cocok dengan NIM dan Email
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

  -- Jika tidak ditemukan
  IF v_profile IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Kombinasi NIM dan Alamat Gmail tidak cocok dengan data pengurus terdaftar.'
    );
  END IF;

  -- Jika status akun ditolak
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

-- 2. FUNGSI RESET PASSWORD DENGAN ENKRIPSI BCRYPT SUPABASE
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
  v_user_id UUID;
  v_encrypted_pw TEXT;
BEGIN
  -- 1. Validasi panjang kata sandi
  IF length(p_new_password) < 6 THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Kata sandi baru minimal harus 6 karakter.'
    );
  END IF;

  -- 2. Cari ID pengguna berdasarkan kombinasi NIM & Email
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

  -- 3. Enkripsi kata sandi baru menggunakan ekstensi pgcrypto (Blowfish / bcrypt)
  v_encrypted_pw := extensions.crypt(p_new_password, extensions.gen_salt('bf'));

  -- 4. Perbarui kata sandi di auth.users
  UPDATE auth.users
  SET 
    encrypted_password = v_encrypted_pw,
    updated_at = now()
  WHERE id = v_user_id;

  -- 5. Sinkronisasi kolom email di profiles jika sebelumnya belum tersimpan
  UPDATE public.profiles
  SET 
    email = v_clean_email,
    updated_at = now()
  WHERE id = v_user_id;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Kata sandi akun Anda berhasil diperbarui! Silakan masuk menggunakan kata sandi baru.',
    'user_id', v_user_id
  );
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object(
    'success', false,
    'message', 'Terjadi kesalahan sistem saat memperbarui kata sandi: ' || SQLERRM
  );
END;
$$;

-- 3. BERIKAN HAK AKSES EKSEKUSI KE ROLE SUPABASE
GRANT EXECUTE ON FUNCTION public.verify_reset_identity(TEXT, TEXT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reset_member_password(TEXT, TEXT, TEXT) TO anon, authenticated, service_role;
