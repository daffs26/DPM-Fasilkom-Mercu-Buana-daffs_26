-- ==============================================================================
-- AUDITMAWA DPM FASILKOM UNIVERSITAS MERCU BUANA
-- MASTER DATABASE SCHEMA & SEED DATA (VERSI TERBARU & BERSIH)
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 2. TABEL ORMAWA (Entitas Lembaga Mahasiswa di Lingkungan FASILKOM)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.ormawa (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  full_name TEXT NOT NULL,
  short_name TEXT NOT NULL,
  type TEXT NOT NULL,
  logo TEXT,
  pdh_color_name TEXT,
  pagu_anggaran NUMERIC DEFAULT 0,
  serapan_anggaran NUMERIC DEFAULT 0,
  ketua TEXT DEFAULT 'Nama Ketua',
  instagram TEXT,
  color JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ==============================================================================
-- 3. TABEL PROFILES (Akun Pengurus DPM & Civitas Akademik)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT UNIQUE NOT NULL,
  nim TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  ormawa_id TEXT NOT NULL DEFAULT 'dpm' REFERENCES public.ormawa(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'civitas',
  avatar TEXT,
  status TEXT DEFAULT 'approved' CHECK (status IN ('approved', 'pending', 'rejected')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ==============================================================================
-- 4. TABEL SESI MULTI-DEVICE (Maksimal 2 Perangkat per Pengurus)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  device_info TEXT,
  session_token TEXT,
  last_active TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ==============================================================================
-- 5. TABEL PROGRAM KERJA (PROKER)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.proker (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ormawa_id TEXT NOT NULL REFERENCES public.ormawa(id) ON DELETE CASCADE,
  period_id TEXT DEFAULT '2025/2026',
  created_by TEXT,
  title TEXT NOT NULL,
  divisi TEXT,
  pic TEXT,
  pic_contact TEXT,
  start_date DATE,
  end_date DATE,
  location TEXT,
  target_audience TEXT,
  target_peserta INTEGER DEFAULT 0,
  rab NUMERIC DEFAULT 0,
  description TEXT,
  status TEXT DEFAULT 'draft',
  proposal_data JSONB DEFAULT '{}'::jsonb,
  inspection_data JSONB DEFAULT '{}'::jsonb,
  lpj_data JSONB DEFAULT '{}'::jsonb,
  other_docs JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ==============================================================================
-- 6. TABEL TRANSAKSI ANGGARAN (KAS & REALISASI ORMAWA)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.budget_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ormawa_id TEXT NOT NULL REFERENCES public.ormawa(id) ON DELETE CASCADE,
  period_id TEXT DEFAULT '2025/2026',
  proker_id UUID REFERENCES public.proker(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('pemasukan', 'pengeluaran')),
  nominal NUMERIC NOT NULL CHECK (nominal >= 0),
  keterangan TEXT,
  tanggal DATE DEFAULT CURRENT_DATE,
  receipt_url TEXT,
  created_by TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ==============================================================================
-- 7. TABEL SURAT PERINGATAN (SP)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.surat_peringatan (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nomor_sp TEXT NOT NULL,
  proker_id UUID REFERENCES public.proker(id) ON DELETE SET NULL,
  ormawa_id TEXT NOT NULL REFERENCES public.ormawa(id) ON DELETE CASCADE,
  period_id TEXT DEFAULT '2025/2026',
  tingkat TEXT NOT NULL CHECK (tingkat IN ('SP1', 'SP2', 'SP3')),
  perihal TEXT NOT NULL,
  keterangan TEXT,
  tenggat_klarifikasi DATE,
  status TEXT DEFAULT 'aktif' CHECK (status IN ('aktif', 'selesai', 'dibatalkan')),
  response_data JSONB DEFAULT '{}'::jsonb,
  issued_by TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- ==============================================================================
-- 8. TABEL NOTIFIKASI
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_ormawa_id TEXT DEFAULT 'all',
  recipient_user_id UUID,
  type TEXT DEFAULT 'info',
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ==============================================================================
-- 9. TABEL TEMPLATE DOKUMEN RESMI DPM
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.document_templates (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT,
  category_slug TEXT DEFAULT 'lainnya',
  format TEXT DEFAULT 'DOCX',
  file_size TEXT DEFAULT '150 KB',
  periode TEXT DEFAULT '2025/2026',
  is_official BOOLEAN DEFAULT true,
  author TEXT DEFAULT 'DPM FASILKOM UMB',
  description TEXT,
  tags JSONB DEFAULT '[]'::jsonb,
  fields JSONB DEFAULT '[]'::jsonb,
  content_preview TEXT,
  file_url TEXT,
  uploaded_by TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- ==============================================================================
-- 10. TABEL ACTIVITY LOGS
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_name TEXT,
  user_role TEXT,
  ormawa_id TEXT,
  action TEXT,
  target TEXT,
  details JSONB DEFAULT '{}'::jsonb,
  timestamp TIMESTAMPTZ DEFAULT now()
);

-- ==============================================================================
-- 11. STORAGE BUCKETS (JIKA EKSTENSI STORAGE AKTIF DI SUPABASE)
-- ==============================================================================
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.schemata WHERE schema_name = 'storage') THEN
    INSERT INTO storage.buckets (id, name, public)
    VALUES 
      ('proposals', 'proposals', true),
      ('lpj-documents', 'lpj-documents', true),
      ('receipts', 'receipts', true),
      ('templates', 'templates', true)
    ON CONFLICT (id) DO NOTHING;
  END IF;
END $$;

-- ==============================================================================
-- 12. RPC FUNCTIONS: LOGIN & REGISTRASI
-- ==============================================================================

-- Resolusi login username atau NIM ke virtual email
CREATE OR REPLACE FUNCTION public.resolve_login_identifier(p_identifier TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_clean TEXT := lower(trim(p_identifier));
  v_profile RECORD;
  v_email TEXT;
BEGIN
  SELECT p.* INTO v_profile
  FROM public.profiles p
  WHERE lower(p.username) = v_clean OR p.nim = trim(p_identifier)
  LIMIT 1;

  IF FOUND THEN
    v_email := lower(v_profile.username) || '.auditmawa@gmail.com';
    RETURN jsonb_build_object(
      'found', true,
      'email', v_email,
      'username', v_profile.username,
      'nim', v_profile.nim,
      'role', v_profile.role,
      'status', v_profile.status
    );
  END IF;

  RETURN jsonb_build_object('found', false);
END;
$$;

-- Cek ketersediaan username / NIM untuk validasi form real-time
CREATE OR REPLACE FUNCTION public.check_registration_status(p_identifier TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_clean TEXT := lower(trim(p_identifier));
  v_found BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE lower(username) = v_clean OR nim = trim(p_identifier)
  ) INTO v_found;

  RETURN jsonb_build_object('found', v_found);
END;
$$;

-- Registrasi sesi perangkat (Maks 2 perangkat aktif)
CREATE OR REPLACE FUNCTION public.register_user_session(
  p_device_info TEXT,
  p_session_token TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id UUID := auth.uid();
BEGIN
  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'message', 'Unauthorized');
  END IF;

  INSERT INTO public.user_sessions (user_id, device_info, session_token, last_active)
  VALUES (v_user_id, p_device_info, p_session_token, now());

  -- Pertahankan 2 sesi terbaru
  DELETE FROM public.user_sessions
  WHERE id IN (
    SELECT id FROM public.user_sessions
    WHERE user_id = v_user_id
    ORDER BY last_active DESC
    OFFSET 2
  );

  RETURN jsonb_build_object('success', true);
END;
$$;

-- Registrasi resmi pengurus DPM (Bypass Rate Limit & Email Confirmation via Gmail)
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
-- 13. DATA AWAL (SEED): ORMAWA RESMI FASILKOM
-- ==============================================================================
INSERT INTO public.ormawa (id, name, full_name, short_name, type, logo, pdh_color_name, pagu_anggaran, serapan_anggaran, ketua, instagram, color)
VALUES
  (
    'dpm',
    'DPM UMB',
    'Dewan Perwakilan Mahasiswa Fakultas Ilmu Komputer',
    'DPM',
    'Lembaga Legislatif Fasilkom',
    '/logos/logo-dpm.png',
    'Hitam (DPM)',
    4840000,
    0,
    'Muhammad Daffa Aulia Syahrul',
    'dpmfasilkom.umb',
    '{"primary": "#090D16", "accent": "#D97706", "badgeBg": "bg-slate-900 text-white border-slate-700", "tagBg": "bg-slate-900 text-white", "borderActive": "border-slate-900", "ring": "ring-slate-900", "border": "border-slate-800", "bgLight": "bg-slate-100 text-slate-900"}'::jsonb
  ),
  (
    'bem',
    'BEM FASILKOM UMB',
    'Badan Eksekutif Mahasiswa Fakultas Ilmu Komputer',
    'BEM',
    'Lembaga Eksekutif Fasilkom',
    '/logos/logo-bem.png',
    'Biru Muda (BEM)',
    17500000,
    0,
    'Nama Ketua BEM',
    'bemfasilkom.umb',
    '{"primary": "#0284C7", "accent": "#38BDF8", "badgeBg": "bg-sky-100 text-sky-800 border-sky-200", "tagBg": "bg-sky-500 text-white", "borderActive": "border-sky-500", "ring": "ring-sky-400", "border": "border-sky-300", "bgLight": "bg-sky-50 text-sky-800"}'::jsonb
  ),
  (
    'himti',
    'HIMTI UMB',
    'Himpunan Mahasiswa Teknik Informatika',
    'HIMTI',
    'Lembaga Eksekutif Teknik Informatika',
    '/logos/logo-himti.png',
    'Biru Dongker (HiMTI)',
    25500000,
    0,
    'Nama Ketua HIMTI',
    'himti.umb',
    '{"primary": "#172554", "accent": "#1E3A8A", "badgeBg": "bg-[#172554] text-blue-100 border-blue-900", "tagBg": "bg-[#172554] text-white", "borderActive": "border-blue-950", "ring": "ring-blue-900", "border": "border-blue-900", "bgLight": "bg-blue-50 text-blue-950"}'::jsonb
  ),
  (
    'himsisfo',
    'HIMSISFO UMB',
    'Himpunan Mahasiswa Sistem Informasi',
    'HIMSISFO',
    'Lembaga Eksekutif Sistem Informasi',
    '/logos/logo-himsisfo.png',
    'Krem (HIMSISFO)',
    26000000,
    0,
    'Nama Ketua HIMSISFO',
    'himsisfo_umb',
    '{"primary": "#9A7B56", "accent": "#C7B198", "badgeBg": "bg-[#FBF9F5] text-[#785E43] border-[#E8DEC8]", "tagBg": "bg-[#9A7B56] text-white", "borderActive": "border-[#9A7B56]", "ring": "ring-[#9A7B56]", "border": "border-[#E8DEC8]", "bgLight": "bg-[#FBF9F5] text-[#785E43]"}'::jsonb
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  full_name = EXCLUDED.full_name,
  short_name = EXCLUDED.short_name,
  type = EXCLUDED.type,
  logo = EXCLUDED.logo,
  color = EXCLUDED.color;

-- ==============================================================================
-- 14. SEED AKUN PENGURUS DPM DEFAULT (Password: 123)
-- ==============================================================================
DO $$
BEGIN
  -- Buat akun default menggunakan fungsi register_member (Hanya Ketua Umum & Admin)
  PERFORM public.register_member('Muhammad Daffa Aulia Syahrul', '41822010001', 'dpm', 'ketua', 'ketua', '123', 'daffa@gmail.com');
  PERFORM public.register_member('Muhammad Daffa Aulia Syahrul (Admin)', '41822010000', 'dpm', 'ketua', 'admin', '123', 'admin@gmail.com');
  
  -- Pastikan akun pimpinan & admin langsung berstatus approved
  UPDATE public.profiles SET status = 'approved' WHERE nim IN ('41822010001', '41822010000');
END $$;

-- Normalisasi token auth agar GoTrue (Supabase Auth) tidak mengalami error NULL scan
UPDATE auth.users
SET 
  confirmation_token = COALESCE(confirmation_token, ''),
  recovery_token = COALESCE(recovery_token, ''),
  email_change_token_new = COALESCE(email_change_token_new, ''),
  email_change_token_current = COALESCE(email_change_token_current, ''),
  email_change = COALESCE(email_change, ''),
  phone_change = COALESCE(phone_change, ''),
  phone_change_token = COALESCE(phone_change_token, '');

-- ==============================================================================
-- 15. ROW LEVEL SECURITY (RLS) & POLICIES
-- ==============================================================================

ALTER TABLE public.ormawa ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.proker ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budget_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.surat_peringatan ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.document_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Hak Akses Publik / Pelihat (Civitas & Umum Boleh Membaca Data Transparansi)
CREATE POLICY "Public Read Ormawa" ON public.ormawa FOR SELECT USING (true);
CREATE POLICY "Public Read Profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Public Read Proker" ON public.proker FOR SELECT USING (true);
CREATE POLICY "Public Read Transactions" ON public.budget_transactions FOR SELECT USING (true);
CREATE POLICY "Public Read SP" ON public.surat_peringatan FOR SELECT USING (true);
CREATE POLICY "Public Read Templates" ON public.document_templates FOR SELECT USING (true);
CREATE POLICY "Public Read Notifications" ON public.notifications FOR SELECT USING (true);
CREATE POLICY "Public Read Logs" ON public.activity_logs FOR SELECT USING (true);
CREATE POLICY "User Read Own Sessions" ON public.user_sessions FOR SELECT USING (auth.uid() = user_id);

-- Hak Modifikasi untuk Pengurus yang Login (Authenticated Users)
CREATE POLICY "Auth Manage Ormawa" ON public.ormawa FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth Manage Profiles" ON public.profiles FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth Manage Proker" ON public.proker FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth Manage Transactions" ON public.budget_transactions FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth Manage SP" ON public.surat_peringatan FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth Manage Templates" ON public.document_templates FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth Manage Notifications" ON public.notifications FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth Manage Logs" ON public.activity_logs FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Auth Manage Sessions" ON public.user_sessions FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ==============================================================================
-- 16. FUNGSI PEMULIHAN & RESET KATA SANDI (SELF-SERVICE RESET PASSWORD)
-- ==============================================================================

-- 1. Verifikasi Identitas Pengurus Berdasarkan NIM & Gmail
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

-- 2. Reset Kata Sandi Baru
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

GRANT EXECUTE ON FUNCTION public.verify_reset_identity(TEXT, TEXT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reset_member_password(TEXT, TEXT, TEXT) TO anon, authenticated, service_role;

-- Hak Akses Grant Global
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL ROUTINES IN SCHEMA public TO postgres, anon, authenticated, service_role;
