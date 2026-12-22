-- ==============================================================================
-- MIGRASI 05: UPDATE PAGU ANGGARAN ORMAWA FASILKOM UMB
-- Total Dana Fakultas ke Ormawa: Rp 73.840.000
--   - HIMSISFO UMB : Rp 26.000.000
--   - HIMTI UMB    : Rp 25.500.000
--   - BEM FASILKOM : Rp 17.500.000
--   - DPM FASILKOM : Rp  4.840.000
-- ==============================================================================

UPDATE public.ormawa SET pagu_anggaran = 26000000 WHERE id = 'himsisfo';
UPDATE public.ormawa SET pagu_anggaran = 25500000 WHERE id = 'himti';
UPDATE public.ormawa SET pagu_anggaran = 17500000 WHERE id = 'bem';
UPDATE public.ormawa SET pagu_anggaran = 4840000  WHERE id = 'dpm';

-- Verifikasi total alokasi
SELECT
  id,
  short_name,
  pagu_anggaran,
  serapan_anggaran
FROM public.ormawa
ORDER BY pagu_anggaran DESC;
