-- ==============================================================================
-- MIGRASI 08: DUKUNGAN TANGGAL PELAKSANAAN NON-BERURUTAN (PILIH MANUAL)
-- Menyimpan daftar tanggal spesifik ['YYYY-MM-DD', ...] ketika proker memiliki
-- sela hari (mis. tanggal 9, 10, 14).
-- ==============================================================================

ALTER TABLE public.proker
ADD COLUMN IF NOT EXISTS event_dates JSONB DEFAULT NULL;
