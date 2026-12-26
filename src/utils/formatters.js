/**
 * Shared utility formatters and status badge resolvers
 * for AUDITMAWA DPM FASILKOM UMB
 */

const RUPIAH_FMT = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const NUMBER_FMT = new Intl.NumberFormat('id-ID');
const DEFAULT_DATE_OPTS = { day: 'numeric', month: 'long', year: 'numeric' };

const ORMAWA_MAP = {
  dpm: {
    name: 'DPM FASILKOM',
    shortName: 'DPM',
    type: 'Badan Legislatif Mahasiswa',
    category: 'Legislatif',
    color: 'red',
    hexColor: '#DC2626',
    badgeClass: 'bg-red-50 text-red-700 border-red-200',
    tagClass: 'bg-red-100 text-red-700',
  },
  bem: {
    name: 'BEM FASILKOM',
    shortName: 'BEM',
    type: 'Badan Eksekutif Mahasiswa',
    category: 'Eksekutif',
    color: 'sky',
    hexColor: '#0284C7',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    tagClass: 'bg-sky-100 text-sky-700',
  },
  himti: {
    name: 'HIMTI FASILKOM',
    shortName: 'HIMTI',
    type: 'Himpunan Teknik Informatika',
    category: 'Himpunan Jurusan',
    color: 'blue',
    hexColor: '#172554',
    badgeClass: 'bg-blue-50 text-blue-900 border-blue-200',
    tagClass: 'bg-blue-100 text-blue-900',
  },
  himsisfo: {
    name: 'HIMSISFO FASILKOM',
    shortName: 'HIMSISFO',
    type: 'Himpunan Sistem Informasi',
    category: 'Himpunan Jurusan',
    color: 'amber',
    hexColor: '#9A7B56',
    badgeClass: 'bg-[#FBF9F5] text-[#785E43] border-[#E8DEC8]',
    tagClass: 'bg-[#F5EFEB] text-[#785E43]',
  },
};

const STATUS_BADGES = {
  completed: { label: 'Kegiatan Selesai', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  lpj_pending: { label: 'LPJ Menunggu Review', color: 'bg-red-50 text-red-700 border-red-200' },
  lpj_overdue: { label: 'LPJ Terlambat', color: 'bg-rose-50 text-rose-700 border-rose-200' },
  proposal_pending: { label: 'Menunggu Review', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  proposal_approved: { label: 'Proposal Disetujui', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  in_progress: { label: 'Sedang Berlangsung', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  draft: { label: 'Draf Kegiatan', color: 'bg-slate-100 text-slate-700 border-slate-200' },
};

const TRANSACTION_TYPE_BADGES = {
  termin1: { label: 'Dana Awal (70%)', color: 'bg-red-50 text-red-700 border-red-200' },
  termin2: { label: 'Pelunasan (30%)', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  operasional: { label: 'Operasional Kas', color: 'bg-purple-50 text-purple-700 border-purple-200' },
  konsumsi_logistik: { label: 'Logistik & Konsumsi', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  sponsorship: { label: 'Dana Sponsor', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  pendaftaran: { label: 'Uang Pendaftaran', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  iuran: { label: 'Kas Masuk / Iuran', color: 'bg-teal-50 text-teal-700 border-teal-200' },
  subsidi: { label: 'Subsidi / Hibah', color: 'bg-cyan-50 text-cyan-700 border-cyan-200' },
  pemasukan_lain: { label: 'Pemasukan Lain', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  lainnya: { label: 'Pengeluaran Lain', color: 'bg-slate-100 text-slate-700 border-slate-200' },
};

const extractDigits = (val) => (val == null || val === '' ? '' : String(val).replace(/\D/g, ''));

export const formatRupiah = (num) => (num == null || isNaN(num) ? 'Rp 0' : RUPIAH_FMT.format(num));

export const formatNumber = (num) => (num == null || isNaN(num) ? '0' : NUMBER_FMT.format(num));

/** Format string/number input ke format angka dengan pemisah ribuan (contoh: 1000000 -> "1.000.000") */
export function formatCurrencyInput(val) {
  const digits = extractDigits(val);
  return digits ? Number(digits).toLocaleString('id-ID') : '';
}

/** Mengubah string berpemisah ribuan kembali ke nilai angka murni (contoh: "1.000.000" -> 1000000) */
export function parseCurrencyInput(val) {
  const digits = extractDigits(val);
  return digits ? Number(digits) || 0 : 0;
}

export function formatDateIndo(dateStr, options = DEFAULT_DATE_OPTS) {
  if (!dateStr) return '-';
  if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('id-ID', options);
  }
  const date = new Date(dateStr);
  return isNaN(date.getTime()) ? dateStr : date.toLocaleDateString('id-ID', options);
}

export const formatShortDate = (dateStr) =>
  formatDateIndo(dateStr, { day: 'numeric', month: 'short', year: 'numeric' });

export function formatDateRange(startDate, endDate, options = DEFAULT_DATE_OPTS) {
  if (!startDate && !endDate) return '-';
  if (!startDate) return formatDateIndo(endDate, options);
  if (!endDate || startDate === endDate) return formatDateIndo(startDate, options);
  return `${formatDateIndo(startDate, options)} s/d ${formatDateIndo(endDate, options)}`;
}

export function getOrmawaMetadata(ormawaId) {
  const key = ormawaId?.toLowerCase();
  if (ORMAWA_MAP[key]) return ORMAWA_MAP[key];
  const fallbackName = (ormawaId || 'Ormawa').toUpperCase();
  return {
    name: fallbackName,
    shortName: fallbackName,
    type: 'Organisasi Mahasiswa',
    category: 'Organisasi',
    color: 'slate',
    badgeClass: 'bg-slate-50 text-slate-700 border-slate-200',
    tagClass: 'bg-slate-100 text-slate-700',
  };
}

export const getStatusBadge = (status) => STATUS_BADGES[status] || STATUS_BADGES.draft;

export const getTransactionTypeBadge = (type) => TRANSACTION_TYPE_BADGES[type] || TRANSACTION_TYPE_BADGES.lainnya;
