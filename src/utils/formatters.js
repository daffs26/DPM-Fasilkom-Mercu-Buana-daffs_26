/**
 * Shared utility formatters and status badge resolvers
 * for AUDITMAWA DPM FASILKOM UMB
 */

export function formatRupiah(num) {
  if (num === null || num === undefined || isNaN(num)) return 'Rp 0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(num);
}

export function formatNumber(num) {
  if (num === null || num === undefined || isNaN(num)) return '0';
  return new Intl.NumberFormat('id-ID').format(num);
}

/**
 * Format string/number input ke format angka dengan pemisah ribuan (contoh: 1000000 -> "1.000.000")
 */
export function formatCurrencyInput(val) {
  if (val === null || val === undefined || val === '') return '';
  const digits = String(val).replace(/\D/g, '');
  if (!digits) return '';
  return Number(digits).toLocaleString('id-ID');
}

/**
 * Mengubah string berpemisah ribuan kembali ke nilai angka murni (contoh: "1.000.000" -> 1000000)
 */
export function parseCurrencyInput(val) {
  if (val === null || val === undefined || val === '') return 0;
  const digits = String(val).replace(/\D/g, '');
  return Number(digits) || 0;
}

export function formatDateIndo(dateStr, options = { day: 'numeric', month: 'long', year: 'numeric' }) {
  if (!dateStr) return '-';
  if (typeof dateStr === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString('id-ID', options);
  }
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('id-ID', options);
}

export function formatShortDate(dateStr) {
  return formatDateIndo(dateStr, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateRange(startDate, endDate, options = { day: 'numeric', month: 'long', year: 'numeric' }) {
  if (!startDate && !endDate) return '-';
  if (!startDate) return formatDateIndo(endDate, options);
  if (!endDate || startDate === endDate) return formatDateIndo(startDate, options);
  return `${formatDateIndo(startDate, options)} s/d ${formatDateIndo(endDate, options)}`;
}

export function getOrmawaMetadata(ormawaId) {
  const map = {
    dpm: {
      name: 'DPM FASILKOM',
      shortName: 'DPM',
      type: 'Badan Legislatif Mahasiswa',
      category: 'Legislatif',
      color: 'red',
      hexColor: '#DC2626',
      badgeClass: 'bg-red-50 text-red-700 border-red-200',
      tagClass: 'bg-red-100 text-red-700'
    },
    bem: {
      name: 'BEM FASILKOM',
      shortName: 'BEM',
      type: 'Badan Eksekutif Mahasiswa',
      category: 'Eksekutif',
      color: 'sky',
      hexColor: '#0284C7',
      badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
      tagClass: 'bg-sky-100 text-sky-700'
    },
    himti: {
      name: 'HIMTI FASILKOM',
      shortName: 'HIMTI',
      type: 'Himpunan Teknik Informatika',
      category: 'Himpunan Jurusan',
      color: 'blue',
      hexColor: '#172554',
      badgeClass: 'bg-blue-50 text-blue-900 border-blue-200',
      tagClass: 'bg-blue-100 text-blue-900'
    },
    himsisfo: {
      name: 'HIMSISFO FASILKOM',
      shortName: 'HIMSISFO',
      type: 'Himpunan Sistem Informasi',
      category: 'Himpunan Jurusan',
      color: 'amber',
      hexColor: '#9A7B56',
      badgeClass: 'bg-[#FBF9F5] text-[#785E43] border-[#E8DEC8]',
      tagClass: 'bg-[#F5EFEB] text-[#785E43]'
    }
  };
  return map[ormawaId?.toLowerCase()] || {
    name: (ormawaId || 'Ormawa').toUpperCase(),
    shortName: (ormawaId || 'Ormawa').toUpperCase(),
    type: 'Organisasi Mahasiswa',
    category: 'Organisasi',
    color: 'slate',
    badgeClass: 'bg-slate-50 text-slate-700 border-slate-200',
    tagClass: 'bg-slate-100 text-slate-700'
  };
}

export function getStatusBadge(status) {
  switch (status) {
    case 'completed':
      return { label: 'Kegiatan Selesai', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 'lpj_pending':
      return { label: 'LPJ Menunggu Review', color: 'bg-red-50 text-red-700 border-red-200' };
    case 'lpj_overdue':
      return { label: 'LPJ Terlambat', color: 'bg-rose-50 text-rose-700 border-rose-200' };
    case 'proposal_pending':
      return { label: 'Menunggu Review', color: 'bg-amber-50 text-amber-700 border-amber-200' };
    case 'proposal_approved':
      return { label: 'Proposal Disetujui', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 'in_progress':
      return { label: 'Sedang Berlangsung', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
    case 'draft':
    default:
      return { label: 'Draf Kegiatan', color: 'bg-slate-100 text-slate-700 border-slate-200' };
  }
}

export function getTransactionTypeBadge(type) {
  switch (type) {
    case 'termin1':
      return { label: 'Dana Awal (70%)', color: 'bg-red-50 text-red-700 border-red-200' };
    case 'termin2':
      return { label: 'Pelunasan (30%)', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 'operasional':
      return { label: 'Operasional Kas', color: 'bg-purple-50 text-purple-700 border-purple-200' };
    case 'konsumsi_logistik':
      return { label: 'Logistik & Konsumsi', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
    case 'sponsorship':
      return { label: 'Dana Sponsor', color: 'bg-amber-50 text-amber-700 border-amber-200' };
    case 'pendaftaran':
      return { label: 'Uang Pendaftaran', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 'iuran':
      return { label: 'Kas Masuk / Iuran', color: 'bg-teal-50 text-teal-700 border-teal-200' };
    case 'subsidi':
      return { label: 'Subsidi / Hibah', color: 'bg-cyan-50 text-cyan-700 border-cyan-200' };
    case 'pemasukan_lain':
      return { label: 'Pemasukan Lain', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 'lainnya':
    default:
      return { label: 'Pengeluaran Lain', color: 'bg-slate-100 text-slate-700 border-slate-200' };
  }
}
