import { useState, useEffect } from 'react';

/**
 * Wewenang & Hak Akses Berdasarkan Komisi DPM FASILKOM & Civitas Akademik
 * Sesuai Regulasi Tata Kelola Parlemen Kampus AUDITMAWA DPM FASILKOM UMB
 */

export const DPM_ROLES = {
  KETUA: 'ketua',
  WAKIL: 'wakil',
  SEKRETARIS: 'sekretaris',
  BENDAHARA: 'bendahara',
  KOMISI_PENGAWASAN: 'komisi_pengawasan',
  KOMISI_KEUANGAN: 'komisi_keuangan',
  KOMISI_KOMINFO: 'komisi_kominfo',
  CIVITAS: 'civitas',
};

const SEKRETARIS_CONFIG = {
  label: 'Sekretaris DPM',
  komisi: 'Kesekretariatan',
  description: 'Akses administrasi surat/proker (read-only untuk form pengawasan, SP, dan anggaran).',
  badgeClass: 'bg-emerald-950 text-emerald-200 border-emerald-800',
  shortBadge: 'bg-emerald-100 text-emerald-800',
  canDeleteProker: false,
};

const CIVITAS_CONFIG = {
  label: 'Civitas Akademik UMB',
  komisi: 'Akses Publik / Pelihat',
  description: 'Akses transparansi publik melihat proker, anggaran, kalender, dan kinerja ormawa.',
  badgeClass: 'bg-slate-100 text-slate-800 border-slate-300',
  shortBadge: 'bg-slate-100 text-slate-700',
  canDeleteProker: false,
};

export const DPM_ROLE_CONFIG = {
  ketua: {
    label: 'Ketua DPM',
    komisi: 'Pimpinan Parlemen',
    description: 'Akses penuh manajemen proker, anggaran, serta wewenang cetak & terbitkan SP (read-only pada form pengawasan).',
    badgeClass: 'bg-slate-900 text-white border-slate-700',
    shortBadge: 'bg-slate-900 text-amber-400',
    canDeleteProker: true,
  },
  wakil: {
    label: 'Wakil Ketua DPM',
    komisi: 'Pimpinan Parlemen',
    description: 'Akses penuh fitur & modifikasi proker, anggaran, pengisian form pengawasan & audit, serta cetak SP.',
    badgeClass: 'bg-slate-800 text-white border-slate-700',
    shortBadge: 'bg-slate-800 text-amber-400',
    canDeleteProker: true,
  },
  sekretaris: SEKRETARIS_CONFIG,
  sekre: SEKRETARIS_CONFIG,
  bendahara: {
    label: 'Bendahara DPM',
    komisi: 'Kebendaharaan Internal',
    description: 'Khusus mengelola keuangan & transaksi internal DPM.',
    badgeClass: 'bg-amber-950 text-amber-200 border-amber-800',
    shortBadge: 'bg-amber-100 text-amber-800',
    canDeleteProker: false,
  },
  komisi_pengawasan: {
    label: 'Komisi Pengawasan',
    komisi: 'Komisi I (Pengawasan)',
    description: 'Wewenang pengawasan proker, penambahan & audit LPJ proker (tidak dapat mencetak SP atau menghapus proker).',
    badgeClass: 'bg-red-950 text-red-200 border-red-800',
    shortBadge: 'bg-red-100 text-red-800',
    canDeleteProker: false,
  },
  komisi_keuangan: {
    label: 'Komisi Keuangan',
    komisi: 'Komisi II (Anggaran)',
    description: 'Wewenang alokasi pagu anggaran dan transaksi keuangan seluruh ormawa.',
    badgeClass: 'bg-indigo-950 text-indigo-200 border-indigo-800',
    shortBadge: 'bg-indigo-100 text-indigo-800',
    canDeleteProker: false,
  },
  komisi_kominfo: {
    label: 'Komisi Kominfo',
    komisi: 'Komisi III (Kominfo & Media)',
    description: 'Pengelolaan publikasi & media partner (read-only untuk proker dan anggaran).',
    badgeClass: 'bg-purple-950 text-purple-200 border-purple-800',
    shortBadge: 'bg-purple-100 text-purple-800',
    canDeleteProker: false,
  },
  civitas: CIVITAS_CONFIG,
  guest: CIVITAS_CONFIG,
};

const MOBILE_UA_RE = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i;
const MOBILE_DIRECT_PATHS = {
  komisi_kominfo: '/komisi/kominfo',
  kominfo: '/komisi/kominfo',
  komisi_keuangan: '/komisi/keuangan',
  keuangan: '/komisi/keuangan',
  bendahara: '/komisi/bendahara',
  komisi_bendahara: '/komisi/bendahara',
  komisi_pengawasan: '/komisi/pengawasan',
  pengawasan: '/komisi/pengawasan',
};

const normRole = (role) => (role || '').toLowerCase().trim();
const hasRole = (role, allowed) => allowed.includes(normRole(role));
const isDpmLeaderAction = (role, ormawaId) => (!ormawaId || ormawaId === 'dpm') && isLeaderDPM(role);

export const getRoleConfig = (role) => DPM_ROLE_CONFIG[normRole(role)] || DPM_ROLE_CONFIG.civitas;

export const canModifyProker = (role) => hasRole(role, ['ketua', 'wakil', 'sekretaris', 'sekre', 'komisi_pengawasan']);
export const canDeleteProker = (role) => hasRole(role, ['ketua', 'wakil']);
export const canAuditProker = (role) => hasRole(role, ['komisi_pengawasan', 'wakil']);
export const canManageOrmawaBudget = (role) => hasRole(role, ['ketua', 'wakil', 'komisi_keuangan']);
export const canManageInternalBudget = (role) => hasRole(role, ['ketua', 'wakil', 'komisi_keuangan', 'bendahara']);
export const canAddTransaction = (role, targetOrmawaId) =>
  targetOrmawaId === 'dpm' ? canManageInternalBudget(role) : canManageOrmawaBudget(role);
export const canPrintSP = (role, ormawaId) => isDpmLeaderAction(role, ormawaId);
export const canManageSP = (role, ormawaId) => isDpmLeaderAction(role, ormawaId);
export const canManageTemplates = (role) => hasRole(role, ['ketua', 'wakil', 'sekretaris', 'sekre']);
export const isViewerOnly = (role) => hasRole(role, ['', 'civitas', 'guest']);
export const isLeaderDPM = (role) => hasRole(role, ['ketua', 'wakil']);

const checkMobileViewport = (breakpoint = 1024) =>
  typeof window !== 'undefined' && (window.innerWidth < breakpoint || MOBILE_UA_RE.test(navigator.userAgent));

export const isMobileDevice = () => checkMobileViewport(1024);

export function useIsMobile(breakpoint = 1024) {
  const [isMobile, setIsMobile] = useState(() => isMobileDevice());

  useEffect(() => {
    const handleResize = () => setIsMobile(checkMobileViewport(breakpoint));
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [breakpoint]);

  return isMobile;
}

/** Path direct khusus per-komisi di HP (Ketua & Wakil tetap ke Dashboard). */
export function getMobileDirectPathForRole(role) {
  const r = normRole(role);
  return isLeaderDPM(r) ? null : MOBILE_DIRECT_PATHS[r] || null;
}
