/**
 * Utilitas & Standar Skoring Pengawasan dan Audit DPM FASILKOM UMB
 * Skala per pilar: 0 - 10
 *   0 - 3 : Kurang
 *   4 - 7 : Cukup
 *   8 - 10: Baik
 */

export const PILLAR_MIN_SCORE = 0;
export const PILLAR_MAX_SCORE = 10;
export const AUDIT_PILLAR_COUNT = 5;
export const AUDIT_RAW_MAX = PILLAR_MAX_SCORE * AUDIT_PILLAR_COUNT; // 50

export const AUDIT_PILLARS = [
  {
    key: 'rundownScore',
    pillarKey: 'rundown',
    no: '01',
    title: 'Kedisiplinan Rundown',
    subtitle: 'Ketepatan waktu sesi acara dan ketiadaan delay berlebih',
    bobot: '0 - 10',
    pct: '20%',
  },
  {
    key: 'pesertaScore',
    pillarKey: 'peserta',
    no: '02',
    title: 'Capaian Target Peserta',
    subtitle: 'Realisasi kehadiran peserta dibanding kuota proposal',
    bobot: '0 - 10',
    pct: '20%',
  },
  {
    key: 'anggaranScore',
    pillarKey: 'anggaran',
    no: '03',
    title: 'Efisiensi Anggaran & Bukti Nota',
    subtitle: 'Kesesuaian realisasi dengan RAB dan kelengkapan bukti nota sah',
    bobot: '0 - 10',
    pct: '20%',
  },
  {
    key: 'slaScore',
    pillarKey: 'sla',
    no: '04',
    title: 'Ketepatan Waktu Berkas',
    subtitle: 'Ketepatan waktu pengumpulan Proposal (H-14) dan LPJ (H+14)',
    bobot: '0 - 10',
    pct: '20%',
  },
  {
    key: 'outputScore',
    pillarKey: 'output',
    no: '05',
    title: 'Sikap & Profesionalitas Panitia',
    subtitle: 'Etika, keramahan, koordinasi panitia, dan kepatuhan SOP lapangan',
    bobot: '0 - 10',
    pct: '20%',
  },
];

export const RUNDOWN_ACCURACY_OPTIONS = [
  'On-Time',
  'Terlambat Ringan (< 15 menit)',
  'Terlambat Berat (> 15 menit)',
  'Tidak Terlaksana',
];

export const SOP_COMPLIANCE_OPTIONS = [
  'Sangat Patuh',
  'Patuh',
  'Cukup Patuh',
  'Kurang Patuh',
];

/**
 * Clamp nilai pilar ke rentang bulat 0 - 10 (tanpa mengubah nilai 0 menjadi fallback).
 */
export function clampPillarScore(value, fallback = 8) {
  if (value === null || value === undefined || value === '') return fallback;
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(PILLAR_MAX_SCORE, Math.max(PILLAR_MIN_SCORE, Math.round(num)));
}

/**
 * Konversi aman skor pilar dari data lama (skala 0 - 20) ke skala baru 0 - 10.
 */
export function normalizePillarScore(value, existingAudit, fallback = 8) {
  if (value === null || value === undefined || value === '') return fallback;
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  const isNewScale = existingAudit?.scale === '0-10';
  if (!isNewScale && num > PILLAR_MAX_SCORE) {
    return clampPillarScore(num / 2, fallback);
  }
  return clampPillarScore(num, fallback);
}

/**
 * Ambil kategori penilaian berdasarkan skor 0 - 10.
 * 0 - 3: Kurang | 4 - 7: Cukup | 8 - 10: Baik
 */
export function getScoreCategory(score0to10) {
  const numeric = Number(score0to10);
  const safe = Number.isFinite(numeric) ? numeric : 0;

  if (safe < 4) {
    return {
      key: 'kurang',
      label: 'Kurang',
      range: '0-3',
      badgeCls: 'bg-rose-50 text-rose-700 border-rose-200',
      solidBadgeCls: 'bg-rose-600 text-white border-rose-600',
      barCls: 'bg-rose-500',
      textCls: 'text-rose-700',
      heroBorderCls: 'border-rose-500/40',
    };
  }

  if (safe < 8) {
    return {
      key: 'cukup',
      label: 'Cukup',
      range: '4-7',
      badgeCls: 'bg-amber-50 text-amber-700 border-amber-200',
      solidBadgeCls: 'bg-amber-500 text-white border-amber-500',
      barCls: 'bg-amber-500',
      textCls: 'text-amber-700',
      heroBorderCls: 'border-amber-500/40',
    };
  }

  return {
    key: 'baik',
    label: 'Baik',
    range: '8-10',
    badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    solidBadgeCls: 'bg-emerald-600 text-white border-emerald-600',
    barCls: 'bg-emerald-500',
    textCls: 'text-emerald-700',
    heroBorderCls: 'border-emerald-500/40',
  };
}

/**
 * Hitung ringkasan skor audit lengkap dari 5 nilai pilar (0 - 10).
 * Tetap menghasilkan totalScore (0 - 100) agar kompatibel dengan dashboard, laporan, dan ekspor Excel.
 */
export function calculateAuditSummary(scores = {}) {
  const rundownScore = clampPillarScore(scores.rundownScore, 0);
  const pesertaScore = clampPillarScore(scores.pesertaScore, 0);
  const anggaranScore = clampPillarScore(scores.anggaranScore, 0);
  const slaScore = clampPillarScore(scores.slaScore, 0);
  const outputScore = clampPillarScore(scores.outputScore, 0);

  const rawTotal = rundownScore + pesertaScore + anggaranScore + slaScore + outputScore;
  const averageScore = Number((rawTotal / AUDIT_PILLAR_COUNT).toFixed(1));
  const totalScore = Math.min(100, Math.max(0, Math.round(rawTotal * 2)));
  const category = getScoreCategory(averageScore);

  return {
    scale: '0-10',
    rundownScore,
    pesertaScore,
    anggaranScore,
    slaScore,
    outputScore,
    rawTotal,
    averageScore,
    totalScore,
    predikat: category.label,
    category,
  };
}

/**
 * Dapatkan rata-rata skor skala 0 - 10 dari record proker (mendukung skala baru dan data lama 0 - 100).
 */
export function getAuditAverage0to10(proker) {
  const details = proker?.lpj?.auditDetails;
  if (details && details.averageScore !== undefined && details.averageScore !== null) {
    return Number(details.averageScore);
  }
  const score100 = proker?.lpj?.auditScore;
  if (score100 === null || score100 === undefined) return null;
  const num = Number(score100);
  if (!Number.isFinite(num)) return null;
  return Number((num / 10).toFixed(1));
}
