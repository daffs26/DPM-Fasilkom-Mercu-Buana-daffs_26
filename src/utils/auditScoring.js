/**
 * Utilitas & Standar Skoring Pengawasan dan Audit DPM FASILKOM UMB
 * Sistem Resmi: 5 Pilar x 20% = 100% (4 pertanyaan berbobot per pilar, total 20 pertanyaan)
 *
 * Predikat Nilai Akhir: 85-100% (A), 70-84% (B), 55-69% (C), 0-54% (D)
 */

export const PILLAR_MIN_SCORE = 0;
export const PILLAR_MAX_SCORE = 20;
export const AUDIT_PILLAR_COUNT = 5;
export const AUDIT_RAW_MAX = PILLAR_MAX_SCORE * AUDIT_PILLAR_COUNT;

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

export const RUNDOWN_ACCURACY_OPTIONS = ['On-Time', 'Terlambat Ringan (< 15 menit)', 'Terlambat Berat (> 15 menit)', 'Tidak Terlaksana'];
export const SOP_COMPLIANCE_OPTIONS = ['Sangat Patuh', 'Patuh', 'Cukup Patuh', 'Kurang Patuh'];
export const SUPERVISOR_ROLE_OPTIONS = ['Kepala Komisi Pengawasan', 'Anggota Tim Pengawas', 'BPH / Pimpinan DPM (Pendamping Pengawasan)', 'Lainnya'];
export const SESSION_DAY_OPTIONS = ['Hari 1', 'Hari 2', 'Hari 3', 'Hari 4 / Penutupan'];
export const FIELD_OBSTACLE_OPTIONS = [
  'Waktu / rundown molor',
  'Teknis & perlengkapan',
  'SDM & presensi panitia',
  'Koordinasi mitra / eksternal',
  'Anggaran & kelengkapan nota',
  'Tidak ada kendala',
];

const SCORE_BANDS = [
  { min: 85, key: 'sangat_baik', grade: 'A', label: 'Sangat Baik (A)', shortLabel: 'Sangat Baik', range: '85-100%', tone: 'emerald' },
  { min: 70, key: 'baik', grade: 'B', label: 'Baik (B)', shortLabel: 'Baik', range: '70-84%', tone: 'sky' },
  { min: 55, key: 'cukup', grade: 'C', label: 'Cukup (C)', shortLabel: 'Cukup', range: '55-69%', tone: 'amber' },
  { min: -Infinity, key: 'evaluasi', grade: 'D', label: 'Perlu Evaluasi (D)', shortLabel: 'Perlu Evaluasi', range: '0-54%', tone: 'rose' },
];

const TONE_CLASSES = {
  emerald: { badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200', solidBadgeCls: 'bg-emerald-600 text-white border-emerald-600', barCls: 'bg-emerald-500', textCls: 'text-emerald-700', heroBorderCls: 'border-emerald-500/40' },
  sky: { badgeCls: 'bg-sky-50 text-sky-700 border-sky-200', solidBadgeCls: 'bg-sky-600 text-white border-sky-600', barCls: 'bg-sky-500', textCls: 'text-sky-700', heroBorderCls: 'border-sky-500/40' },
  amber: { badgeCls: 'bg-amber-50 text-amber-800 border-amber-200', solidBadgeCls: 'bg-amber-500 text-white border-amber-500', barCls: 'bg-amber-500', textCls: 'text-amber-700', heroBorderCls: 'border-amber-500/40' },
  rose: { badgeCls: 'bg-rose-50 text-rose-700 border-rose-200', solidBadgeCls: 'bg-rose-600 text-white border-rose-600', barCls: 'bg-rose-500', textCls: 'text-rose-700', heroBorderCls: 'border-rose-500/40' },
};

const clamp = (val, min, max) => Math.min(max, Math.max(min, val));
const clampRatio = (val) => (Number.isFinite(Number(val)) ? clamp(Number(val), 0, 1) : 0);

const sumWeightedAnswers = (questions, answers, max) =>
  clamp(
    roundOneDecimal(questions.reduce((acc, q) => acc + q.weight * clampRatio(answers[q.id]), 0)),
    PILLAR_MIN_SCORE,
    max
  );

/** Hitung jadwal pengawalan LPJ otomatis dari tanggal akhir kegiatan (H+14, H+21, H+30). */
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
  return Number.isFinite(num) ? Math.round(num * 100) / 100 : 0;
}

export const computeSubPillarScore = (subPillar, answers = {}) =>
  sumWeightedAnswers(subPillar.questions, answers, subPillar.weight);

export function clampPillarScore(value, fallback = 15) {
  if (value == null || value === '') return fallback;
  const num = Number(value);
  return Number.isFinite(num) ? clamp(roundOneDecimal(num), PILLAR_MIN_SCORE, PILLAR_MAX_SCORE) : fallback;
}

export function normalizePillarScore(value, existingAudit, fallback = 15) {
  if (value == null || value === '') return fallback;
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return clampPillarScore(existingAudit?.scale === '0-10' ? num * 2 : num, fallback);
}

export function buildInitialQuestionAnswers(existingAudit = null, defaultRatio = 0.75) {
  const saved = existingAudit?.questionAnswers;
  const map = {};

  for (const pillar of AUDIT_PILLARS) {
    const legacyRatio =
      existingAudit && existingAudit[pillar.key] != null
        ? clamp(normalizePillarScore(existingAudit[pillar.key], existingAudit, 15) / PILLAR_MAX_SCORE, 0, 1)
        : defaultRatio;

    for (const q of pillar.questions) {
      map[q.id] = saved && saved[q.id] != null && Number.isFinite(Number(saved[q.id]))
        ? clamp(Number(saved[q.id]), 0, 1)
        : legacyRatio;
    }
  }
  return map;
}

export const computePillarScoreFromAnswers = (pillar, answers = {}) =>
  sumWeightedAnswers(pillar.questions, answers, PILLAR_MAX_SCORE);

export const computeAllScoresFromAnswers = (answers = {}) =>
  Object.fromEntries(AUDIT_PILLARS.map((pillar) => [pillar.key, computePillarScoreFromAnswers(pillar, answers)]));

export function getScoreCategory(score0to100) {
  const safe = Number.isFinite(Number(score0to100)) ? Number(score0to100) : 0;
  const { min: _min, tone, ...band } = SCORE_BANDS.find((b) => safe >= b.min);
  return { ...band, ...TONE_CLASSES[tone] };
}

export function calculateAuditSummary(scores = {}) {
  const pillarScores = Object.fromEntries(AUDIT_PILLARS.map((p) => [p.key, clampPillarScore(scores[p.key], 0)]));
  const sum = Object.values(pillarScores).reduce((acc, v) => acc + v, 0);
  const totalScore = clamp(roundOneDecimal(sum), 0, 100);
  const category = getScoreCategory(totalScore);

  return {
    scale: '20pct-x5',
    ...pillarScores,
    rawTotal: totalScore,
    totalScore,
    predikat: category.label,
    category,
  };
}

export function getAuditPercent(proker) {
  const raw = proker?.lpj?.auditDetails?.totalScore ?? proker?.lpj?.auditScore;
  if (raw == null) return null;
  const num = Number(raw);
  return Number.isFinite(num) ? roundOneDecimal(num) : null;
}
