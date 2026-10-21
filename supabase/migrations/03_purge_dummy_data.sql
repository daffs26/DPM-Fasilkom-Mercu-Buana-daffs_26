-- ==============================================================================
-- MIGRASI 03: PEMBERSIHAN DATA DUMMY & UJI COBA (ZERO DUMMY DATABASE PURGE)
-- AUDITMAWA DPM FASILKOM UNIVERSITAS MERCU BUANA
-- 
-- TUJUAN:
-- Menghapus seluruh rekaman transaksional uji coba / dummy di database Supabase
-- agar lingkungan database 100% bersih dan siap operasional nyata.
--
-- JAMINAN KEAMANAN AKUN (STRICT SAFETY GUARANTEE):
-- 1. Tabel public.profiles dan auth.users TIDAK DIHAPUS (Akun Pengurus & Akun Demo Tetap Utuh).
-- 2. Master Data Ormawa (DPM, BEM, HIMTI, HIMSISFO) dan Template Dokumen TETAP TERJAGA.
-- ==============================================================================

-- 1. Bersihkan Data Transaksional Uji Coba (Dummy Transactions & Proker)
TRUNCATE TABLE public.budget_transactions CASCADE;
TRUNCATE TABLE public.proker CASCADE;
TRUNCATE TABLE public.surat_peringatan CASCADE;
TRUNCATE TABLE public.notifications CASCADE;
TRUNCATE TABLE public.activity_logs CASCADE;
TRUNCATE TABLE public.user_sessions CASCADE;

-- 2. Reset Serapan Anggaran Master Ormawa ke Titik Awal Murni (Rp 0)
UPDATE public.ormawa 
SET serapan_anggaran = 0;

-- 3. Log Konfirmasi Pembersihan Database
DO $$
BEGIN
  RAISE NOTICE 'Pembersihan data dummy berhasil. Seluruh tabel transaksional telah dikosongkan. Akun resmi dan demo login tetap aman.';
END $$;
