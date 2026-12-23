/**
 * Utilitas & Standar Skoring Pengawasan dan Audit DPM FASILKOM UMB
 * Sistem Resmi: 5 Pilar x 20% = 100% (4 pertanyaan berbobot per pilar, total 20 pertanyaan)
 *
 * Predikat Nilai Akhir (0 - 100%):
 *   85 - 100% : Sangat Baik (A)
 *   70 - 84%  : Baik (B)
 *   55 - 69%  : Cukup (C)
 *   0  - 54%  : Perlu Evaluasi (D)
 */

export const PILLAR_MIN_SCORE = 0;
export const PILLAR_MAX_SCORE = 20;
export const AUDIT_PILLAR_COUNT = 5;
export const AUDIT_RAW_MAX = PILLAR_MAX_SCORE * AUDIT_PILLAR_COUNT; // 100

export const PROPOSAL_MIN_DAYS = 5;
export const PROPOSAL_IDEAL_MIN_DAYS = 30;
export const PROPOSAL_IDEAL_MAX_DAYS = 60;
export const LPJ_ESCORT_1_DAYS = 14;
export const LPJ_ESCORT_2_DAYS = 21;
export const LPJ_MAX_DAYS = 30;

export const FULFILLMENT_LEVELS = [
  { ratio: 0, label: '0%', desc: 'Tidak' },
  { ratio: 0.25, label: '25%', desc: 'Minim' },
  { ratio: 0.5, label: '50%', desc: 'Sebagian' },
  { ratio: 0.75, label: '75%', desc: 'Baik' },
  { ratio: 1, label: '100%', desc: 'Penuh' },
];

export const AUDIT_PILLARS = [
  {
    key: 'outputScore',
    pillarKey: 'output',
    no: '01',
    title: 'Keselarasan & Dampak Kegiatan',
    subtitle: 'Kesesuaian proposal & tujuan, dampak nyata bagi peserta/mitra, citra Fasilkom, dan bukti luaran',
    bobot: '0 - 20%',
    pct: '20%',
    subPillars: [
      {
        code: '1A',
        title: 'Kesesuaian Proposal & Tujuan',
        weight: 10,
        questions: [
          { id: 'p1_q1', weight: 5, text: 'Rangkaian kegiatan terlaksana sesuai tujuan, konsep, dan sasaran pada proposal yang disetujui.' },
          { id: 'p1_q2', weight: 5, text: 'Materi atau aksi kegiatan relevan serta menjawab kebutuhan nyata peserta atau mitra sasaran.' },
        ],
      },
      {
        code: '1B',
        title: 'Dampak Nyata & Citra Fasilkom',
        weight: 10,
        questions: [
          { id: 'p1_q3', weight: 5, text: 'Kegiatan membawa citra positif serta memperkuat reputasi keilmuan dan Fakultas Ilmu Komputer UMB.' },
          { id: 'p1_q4', weight: 5, text: 'Dokumentasi luaran (foto, video, testimoni, atau karya kegiatan) lengkap dan dapat diverifikasi.' },
        ],
      },
    ],
  },
  {
    key: 'slaScore',
    pillarKey: 'sla',
    no: '02',
    title: 'Disiplin Administrasi & Berkas',
    subtitle: 'Proposal diajukan 1-2 bulan sebelum kegiatan (batas H-5 sebelum acara). LPJ dipantau hari ke-14/21, paling lambat selesai 1 bulan.',
    bobot: '0 - 20%',
    pct: '20%',
    subPillars: [
      {
        code: '2A',
        title: 'Proposal, Izin & Dispensasi',
        weight: 10,
        questions: [
          { id: 'p2_q1', weight: 5, text: 'Proposal diajukan tepat waktu (ideal H-2 s.d. H-1 bulan, paling lambat H-5 hari sebelum acara).' },
          { id: 'p2_q2', weight: 5, text: 'Surat izin, dispensasi, dan berkas pendukung administrasi disusun rapi, sah, serta lengkap sebelum acara.' },
        ],
      },
      {
        code: '2B',
        title: 'Kepatuhan LPJ & Revisi',
        weight: 10,
        questions: [
          { id: 'p2_q3', weight: 5, text: 'Pengumpulan LPJ mematuhi alur pengawalan DPM (H+14, H+21) dan batas akhir maksimal 1 bulan pasca-acara.' },
          { id: 'p2_q4', weight: 5, text: 'Catatan revisi administrasi atau perbaikan dokumen dari DPM ditindaklanjuti secara cepat dan tertib.' },
        ],
      },
    ],
  },
  {
    key: 'anggaranScore',
    pillarKey: 'anggaran',
    no: '03',
    title: 'Transparansi Anggaran & Bukti Nota',
    subtitle: 'Alur pencairan didampingi DPM, kesesuaian realisasi RAB, kerapian nota, dan keterbukaan sisa dana',
    bobot: '0 - 20%',
    pct: '20%',
    subPillars: [
      {
        code: '3A',
        title: 'Prosedur Pencairan & RAB',
        weight: 10,
        questions: [
          { id: 'p3_q1', weight: 5, text: 'Alur pengajuan dan pencairan dana dilakukan sesuai prosedur resmi serta didampingi oleh DPM.' },
          { id: 'p3_q2', weight: 5, text: 'Realisasi penggunaan dana selaras dengan pos RAB yang disetujui tanpa pengeluaran fiktif atau tidak wajar.' },
        ],
      },
      {
        code: '3B',
        title: 'Bukti Nota & Keterbukaan Dana',
        weight: 10,
        questions: [
          { id: 'p3_q3', weight: 5, text: 'Seluruh bukti transaksi, kuitansi, dan nota fisik/digital tersimpan rapi, terbaca jelas, dan sesuai nominal.' },
          { id: 'p3_q4', weight: 5, text: 'Perubahan pos anggaran atau sisa dana dicatat transparan dan dilaporkan terbuka dalam pertanggungjawaban.' },
        ],
      },
    ],
  },
  {
    key: 'rundownScore',
    pillarKey: 'rundown',
    no: '04',
    title: 'Koordinasi, Rundown & Tata Kelola',
    subtitle: 'Ketepatan rundown tanpa bentrok, kesiapan teknis, efektivitas jobdesk, dan komunikasi lintas pihak',
    bobot: '0 - 20%',
    pct: '20%',
    subPillars: [
      {
        code: '4A',
        title: 'Rundown & Kesiapan Teknis',
        weight: 10,
        questions: [
          { id: 'p4_q1', weight: 5, text: 'Rundown acara berjalan tepat waktu tanpa keterlambatan berat atau bentrok dengan agenda kampus lain.' },
          { id: 'p4_q2', weight: 5, text: 'Kesiapan teknis, perlengkapan, rencana cadangan, serta penanganan kendala di lokasi berjalan sigap.' },
        ],
      },
      {
        code: '4B',
        title: 'Jobdesk & Komunikasi Lintas Pihak',
        weight: 10,
        questions: [
          { id: 'p4_q3', weight: 5, text: 'Pembagian tugas (jobdesk) antar-divisi jelas dan dijalankan efektif dari persiapan hingga pelaksanaan.' },
          { id: 'p4_q4', weight: 5, text: 'Komunikasi panitia dengan mitra, dosen/kaprodi, dan tim pengawas DPM berjalan proaktif dan terbuka.' },
        ],
      },
    ],
  },
  {
    key: 'pesertaScore',
    pillarKey: 'peserta',
    no: '05',
    title: 'Partisipasi & Etika Organisasi',
    subtitle: 'Kehadiran peserta/mitra & panitia, etika komunikasi, sikap, serta kerapian atribut/PDL dan SOP',
    bobot: '0 - 20%',
    pct: '20%',
    subPillars: [
      {
        code: '5A',
        title: 'Kehadiran Peserta/Mitra & Panitia',
        weight: 10,
        questions: [
          { id: 'p5_q1', weight: 5, text: 'Tingkat kehadiran peserta atau mitra mencapai atau melampaui target yang direncanakan dalam proposal.' },
          { id: 'p5_q2', weight: 5, text: 'Presensi, keaktifan, dan keterlibatan panitia selama acara berlangsung konsisten sesuai susunan panitia.' },
        ],
      },
      {
        code: '5B',
        title: 'Etika, Sikap & Atribut/PDL',
        weight: 10,
        questions: [
          { id: 'p5_q3', weight: 5, text: 'Etika komunikasi, sikap, dan keramahan panitia terjaga saat berinteraksi dengan peserta, mitra, dan dosen.' },
          { id: 'p5_q4', weight: 5, text: 'Kerapian atribut/PDL, disiplin aturan lokasi, serta kepatuhan pada SOP dan AD/ART organisasi terlaksana baik.' },
        ],
      },
    ],
  },
].map((pillar) => ({
  ...pillar,
  questions: pillar.subPillars.flatMap((sp) => sp.questions),
}));

export const TOTAL_AUDIT_SUB_PILLARS = AUDIT_PILLARS.reduce((sum, p) => sum + p.subPillars.length, 0);
export const TOTAL_AUDIT_QUESTIONS = AUDIT_PILLARS.reduce((sum, p) => sum + p.questions.length, 0);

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

export const SUPERVISOR_ROLE_OPTIONS = [
  'Kepala Komisi Pengawasan',
  'Anggota Tim Pengawas',
  'BPH / Pimpinan DPM (Pendamping Pengawasan)',
  'Lainnya',
];

export const SESSION_DAY_OPTIONS = [
  'Hari 1',
  'Hari 2',
  'Hari 3',
  'Hari 4 / Penutupan',
];

export const FIELD_OBSTACLE_OPTIONS = [
  'Waktu / rundown molor',
  'Teknis & perlengkapan',
  'SDM & presensi panitia',
  'Koordinasi mitra / eksternal',
  'Anggaran & kelengkapan nota',
  'Tidak ada kendala',
];

/**
 * Hitung jadwal pengawalan LPJ otomatis dari tanggal akhir kegiatan (H+14, H+21, dan batas maks. 1 bulan / H+30).
 */
export function buildLpjSchedule(endDateStr) {
  if (!endDateStr) return null;
  const base = new Date(`${endDateStr}T00:00:00`);
  if (Number.isNaN(base.getTime())) return null;

  const fmt = (offsetDays) => {
    const d = new Date(base);
    d.setDate(d.getDate() + offsetDays);
    return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  return [
    { label: 'Pengawalan H+14', date: fmt(14) },
    { label: 'Pengawalan H+21', date: fmt(21) },
    { label: 'Batas Akhir LPJ (1 Bulan)', date: fmt(30) },
  ];
}

export function roundOneDecimal(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100) / 100;
}

/**
 * Hitung poin sub-pilar (0 - 10%) dari jawaban 2 pertanyaannya.
 */
export function computeSubPillarScore(subPillar, answers = {}) {
  const sum = subPillar.questions.reduce((acc, q) => {
    const ratio = Number(answers[q.id]);
    const safeRatio = Number.isFinite(ratio) ? Math.min(1, Math.max(0, ratio)) : 0;
    return acc + q.weight * safeRatio;
  }, 0);
  return Math.min(subPillar.weight, Math.max(0, roundOneDecimal(sum)));
}

/**
 * Clamp nilai pilar ke rentang 0 - 20% (maksimal 1 desimal).
 */
export function clampPillarScore(value, fallback = 15) {
  if (value === null || value === undefined || value === '') return fallback;
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(PILLAR_MAX_SCORE, Math.max(PILLAR_MIN_SCORE, roundOneDecimal(num)));
}

/**
 * Konversi aman skor pilar dari data lama (skala 0 - 10) ke skala resmi 0 - 20%.
 */
export function normalizePillarScore(value, existingAudit, fallback = 15) {
  if (value === null || value === undefined || value === '') return fallback;
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  if (existingAudit?.scale === '0-10') {
    return clampPillarScore(num * 2, fallback);
  }
  return clampPillarScore(num, fallback);
}

/**
 * Buat peta jawaban default (ratio 0..1) untuk 20 pertanyaan berbobot.
 */
export function buildInitialQuestionAnswers(existingAudit = null, defaultRatio = 0.75) {
  const saved = existingAudit?.questionAnswers;
  const map = {};

  AUDIT_PILLARS.forEach((pillar) => {
    const legacyRatio = existingAudit && existingAudit[pillar.key] !== undefined && existingAudit[pillar.key] !== null
      ? Math.min(1, Math.max(0, normalizePillarScore(existingAudit[pillar.key], existingAudit, 15) / PILLAR_MAX_SCORE))
      : defaultRatio;

    pillar.questions.forEach((q) => {
      if (saved && saved[q.id] !== undefined && saved[q.id] !== null) {
        const val = Number(saved[q.id]);
        map[q.id] = Number.isFinite(val) ? Math.min(1, Math.max(0, val)) : legacyRatio;
      } else {
        map[q.id] = legacyRatio;
      }
    });
  });

  return map;
}

/**
 * Hitung poin pilar (0 - 20%) langsung dari jawaban pertanyaan berbobotnya.
 */
export function computePillarScoreFromAnswers(pillar, answers = {}) {
  const sum = pillar.questions.reduce((acc, q) => {
    const ratio = Number(answers[q.id]);
    const safeRatio = Number.isFinite(ratio) ? Math.min(1, Math.max(0, ratio)) : 0;
    return acc + q.weight * safeRatio;
  }, 0);
  return Math.min(PILLAR_MAX_SCORE, Math.max(PILLAR_MIN_SCORE, roundOneDecimal(sum)));
}

/**
 * Hitung seluruh 5 skor pilar (0 - 20%) dari peta jawaban 20 pertanyaan.
 */
export function computeAllScoresFromAnswers(answers = {}) {
  const scores = {};
  AUDIT_PILLARS.forEach((pillar) => {
    scores[pillar.key] = computePillarScoreFromAnswers(pillar, answers);
  });
  return scores;
}

/**
 * Ambil kategori predikat resmi berdasarkan skor akhir persentase 0 - 100%.
 *   85 - 100% : Sangat Baik (A)
 *   70 - 84%  : Baik (B)
 *   55 - 69%  : Cukup (C)
 *   0  - 54%  : Perlu Evaluasi (D)
 */
export function getScoreCategory(score0to100) {
  const numeric = Number(score0to100);
  const safe = Number.isFinite(numeric) ? numeric : 0;

  if (safe >= 85) {
    return {
      key: 'sangat_baik',
      grade: 'A',
      label: 'Sangat Baik (A)',
      shortLabel: 'Sangat Baik',
      range: '85-100%',
      badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      solidBadgeCls: 'bg-emerald-600 text-white border-emerald-600',
      barCls: 'bg-emerald-500',
      textCls: 'text-emerald-700',
      heroBorderCls: 'border-emerald-500/40',
    };
  }

  if (safe >= 70) {
    return {
      key: 'baik',
      grade: 'B',
      label: 'Baik (B)',
      shortLabel: 'Baik',
      range: '70-84%',
      badgeCls: 'bg-sky-50 text-sky-700 border-sky-200',
      solidBadgeCls: 'bg-sky-600 text-white border-sky-600',
      barCls: 'bg-sky-500',
      textCls: 'text-sky-700',
      heroBorderCls: 'border-sky-500/40',
    };
  }

  if (safe >= 55) {
    return {
      key: 'cukup',
      grade: 'C',
      label: 'Cukup (C)',
      shortLabel: 'Cukup',
      range: '55-69%',
      badgeCls: 'bg-amber-50 text-amber-800 border-amber-200',
      solidBadgeCls: 'bg-amber-500 text-white border-amber-500',
      barCls: 'bg-amber-500',
      textCls: 'text-amber-700',
      heroBorderCls: 'border-amber-500/40',
    };
  }

  return {
    key: 'evaluasi',
    grade: 'D',
    label: 'Perlu Evaluasi (D)',
    shortLabel: 'Perlu Evaluasi',
    range: '0-54%',
    badgeCls: 'bg-rose-50 text-rose-700 border-rose-200',
    solidBadgeCls: 'bg-rose-600 text-white border-rose-600',
    barCls: 'bg-rose-500',
    textCls: 'text-rose-700',
    heroBorderCls: 'border-rose-500/40',
  };
}

/**
 * Hitung ringkasan skor audit lengkap dari 5 nilai pilar (masing-masing 0 - 20%, total 0 - 100%).
 */
export function calculateAuditSummary(scores = {}) {
  const outputScore = clampPillarScore(scores.outputScore, 0);
  const slaScore = clampPillarScore(scores.slaScore, 0);
  const anggaranScore = clampPillarScore(scores.anggaranScore, 0);
  const rundownScore = clampPillarScore(scores.rundownScore, 0);
  const pesertaScore = clampPillarScore(scores.pesertaScore, 0);

  const totalScore = Math.min(
    100,
    Math.max(0, roundOneDecimal(outputScore + slaScore + anggaranScore + rundownScore + pesertaScore))
  );
  const category = getScoreCategory(totalScore);

  return {
    scale: '20pct-x5',
    outputScore,
    slaScore,
    anggaranScore,
    rundownScore,
    pesertaScore,
    rawTotal: totalScore,
    totalScore,
    predikat: category.label,
    category,
  };
}

/**
 * Dapatkan skor akhir persentase (0 - 100) dari record proker.
 */
export function getAuditPercent(proker) {
  const details = proker?.lpj?.auditDetails;
  if (details && details.totalScore !== undefined && details.totalScore !== null) {
    const val = Number(details.totalScore);
    if (Number.isFinite(val)) return roundOneDecimal(val);
  }
  const score = proker?.lpj?.auditScore;
  if (score === null || score === undefined) return null;
  const num = Number(score);
  if (!Number.isFinite(num)) return null;
  return roundOneDecimal(num);
}
