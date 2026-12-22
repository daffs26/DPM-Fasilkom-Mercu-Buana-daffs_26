-- ==============================================================================
-- MIGRASI 06: KOSONGKAN DATA OPERASIONAL, PERTAHANKAN DANA ORMAWA & SERAPAN DANA
-- AUDITMAWA DPM FASILKOM UNIVERSITAS MERCU BUANA
--
-- YANG DIPERTAHANKAN (TIDAK DIHAPUS / TIDAK DI-RESET):
--   1. public.ormawa              -> pagu_anggaran (dana ormawa) & serapan_anggaran
--   2. public.budget_transactions -> seluruh transaksi serapan dana & kas
--   3. public.profiles & auth.users -> seluruh akun pengurus & admin
--   4. public.document_templates  -> template dokumen resmi DPM
--
-- YANG DIKOSONGKAN:
--   1. public.surat_peringatan
--   2. public.notifications
--   3. public.activity_logs
--   4. public.user_sessions
--   5. public.proker
--
-- CATATAN KEAMANAN:
-- Menggunakan DELETE (bukan TRUNCATE ... CASCADE) dan melepas relasi proker_id
-- terlebih dahulu agar data budget_transactions tidak ikut terhapus.
-- ==============================================================================

BEGIN;

-- 1. Lepas relasi foreign key ke proker agar transaksi serapan dana tetap utuh
UPDATE public.budget_transactions
SET proker_id = NULL
WHERE proker_id IS NOT NULL;

UPDATE public.surat_peringatan
SET proker_id = NULL
WHERE proker_id IS NOT NULL;

-- 2. Hapus seluruh data operasional selain data anggaran dan akun
DELETE FROM public.surat_peringatan;
DELETE FROM public.notifications;
DELETE FROM public.activity_logs;
DELETE FROM public.user_sessions;
DELETE FROM public.proker;

COMMIT;

-- 3. Verifikasi hasil (pastikan pagu_anggaran, serapan_anggaran, dan transaksi tetap utuh)
SELECT 'proker' AS tabel, COUNT(*) AS jumlah_baris FROM public.proker
UNION ALL SELECT 'surat_peringatan', COUNT(*) FROM public.surat_peringatan
UNION ALL SELECT 'notifications', COUNT(*) FROM public.notifications
UNION ALL SELECT 'activity_logs', COUNT(*) FROM public.activity_logs
UNION ALL SELECT 'budget_transactions', COUNT(*) FROM public.budget_transactions
UNION ALL SELECT 'profiles', COUNT(*) FROM public.profiles
UNION ALL SELECT 'document_templates', COUNT(*) FROM public.document_templates;

SELECT
  id,
  short_name,
  pagu_anggaran,
  serapan_anggaran
FROM public.ormawa
ORDER BY pagu_anggaran DESC;
