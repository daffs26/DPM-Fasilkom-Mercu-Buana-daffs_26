import React, { useState, useMemo, useEffect } from 'react';
import { useStore } from '@/store/useStore';
import { useShallow } from 'zustand/react/shallow';
import {
  CheckCircle2,
  ClipboardCheck,
  ShieldCheck,
  AlertCircle,
  Printer,
  Calendar,
  Building2,
  Plus,
  ArrowRight,
  Link2,
} from 'lucide-react';
import { formatDateRange, formatRupiah } from '@/utils/formatters';
import { canAuditProker, canModifyProker } from '@/utils/permissions';
import {
  RUNDOWN_ACCURACY_OPTIONS,
  SOP_COMPLIANCE_OPTIONS,
  SUPERVISOR_ROLE_OPTIONS,
  SESSION_DAY_OPTIONS,
  FIELD_OBSTACLE_OPTIONS,
  TOTAL_AUDIT_QUESTIONS,
  buildInitialQuestionAnswers,
  computeAllScoresFromAnswers,
  buildLpjSchedule,
  calculateAuditSummary,
} from '@/utils/auditScoring';
import WeightedPillarAccordion from './WeightedPillarAccordion';
import DropdownSelect from '@/components/ui/dropdown-select';
import { RATE_LIMIT_POLICIES } from '@/utils/rateLimiter';
import { useRateLimit } from '@/hooks/useRateLimit';

const RECOMMENDATION_PRESETS = [
  'LPJ lengkap dan pelaksanaan kegiatan berjalan tertib.',
  'Lengkapi bukti nota dan kuitansi fisik pada lampiran LPJ.',
  'Perlu peningkatan ketepatan waktu rundown pada kegiatan berikutnya.',
  'Tingkatkan koordinasi panitia dan capaian partisipasi peserta.',
];

export default function FormPengawasanView({ initialProkerId = '', onOpenAddProker, onPrintDoc }) {
  const { ormawas, prokers, currentUser, saveInspection, auditLPJ } = useStore(
    useShallow((state) => ({
      ormawas: state.ormawas,
      prokers: state.prokers,
      currentUser: state.currentUser,
      saveInspection: state.saveInspection,
      auditLPJ: state.auditLPJ,
    }))
  );

  const canAudit = canAuditProker(currentUser?.role);
  const canAddProker = canModifyProker(currentUser?.role);

  const [selectedOrmawaId, setSelectedOrmawaId] = useState('all');
  const [selectedProkerId, setSelectedProkerId] = useState(initialProkerId || '');

  // State Inspeksi Lapangan (Hari-H) mengacu pada Formulir Pengawasan KPI
  const [inspectorName, setInspectorName] = useState(currentUser?.name || '');
  const [inspectorNim, setInspectorNim] = useState(currentUser?.nim || '');
  const [inspectorRole, setInspectorRole] = useState(SUPERVISOR_ROLE_OPTIONS[1]);
  const [sessionLabel, setSessionLabel] = useState(SESSION_DAY_OPTIONS[0]);
  const [mitraLocation, setMitraLocation] = useState('');
  const [rundownAccuracy, setRundownAccuracy] = useState('On-Time');
  const [sopCompliance, setSopCompliance] = useState('Sangat Patuh');
  const [realisasiPeserta, setRealisasiPeserta] = useState('');
  const [highlights, setHighlights] = useState('');
  const [obstacles, setObstacles] = useState([]);
  const [budgetOrScheduleChanges, setBudgetOrScheduleChanges] = useState('');
  const [evidencePhotoUrl, setEvidencePhotoUrl] = useState('');
  const [evidenceVideoUrl, setEvidenceVideoUrl] = useState('');
  const [inspectionNotes, setInspectionNotes] = useState('');
  const [inspectionFeedback, setInspectionFeedback] = useState(null);

  // State Penilaian 5 Pilar x 20% = 100% (20 pertanyaan berbobot)
  const [questionAnswers, setQuestionAnswers] = useState(() => buildInitialQuestionAnswers(null, 0.75));
  const [realisasiDana, setRealisasiDana] = useState('0');
  const [catatanDPM, setCatatanDPM] = useState('');
  const [auditFeedback, setAuditFeedback] = useState(null);
  const inspectionRateLimit = useRateLimit('form:pengawasan:inspeksi', RATE_LIMIT_POLICIES.FORM_MUTATION);
  const auditRateLimit = useRateLimit('form:pengawasan:audit', RATE_LIMIT_POLICIES.FORM_MUTATION);

  const filteredProkers = useMemo(() => {
    if (selectedOrmawaId === 'all') return prokers;
    return prokers.filter((p) => p.ormawaId === selectedOrmawaId);
  }, [prokers, selectedOrmawaId]);

  useEffect(() => {
    if (initialProkerId && prokers.some((p) => p.id === initialProkerId)) {
      const target = prokers.find((p) => p.id === initialProkerId);
      setSelectedProkerId(initialProkerId);
      if (target && selectedOrmawaId !== 'all' && target.ormawaId !== selectedOrmawaId) {
        setSelectedOrmawaId(target.ormawaId);
      }
    }
  }, [initialProkerId, prokers, selectedOrmawaId]);

  useEffect(() => {
    if (!filteredProkers.length) {
      setSelectedProkerId('');
      return;
    }
    const stillVisible = filteredProkers.some((p) => p.id === selectedProkerId);
    if (!stillVisible) {
      const firstPending = filteredProkers.find((p) => !p.lpj?.auditDetails);
      setSelectedProkerId((firstPending || filteredProkers[0]).id);
    }
  }, [filteredProkers, selectedProkerId]);

  const activeProker = useMemo(
    () => prokers.find((p) => p.id === selectedProkerId) || null,
    [prokers, selectedProkerId]
  );

  const activeOrmawa = useMemo(
    () => ormawas.find((o) => o.id === activeProker?.ormawaId) || null,
    [ormawas, activeProker]
  );

  // Sinkronkan form setiap kali proker aktif berubah
  useEffect(() => {
    if (!activeProker) return;

    const insp = activeProker.inspection;
    setInspectorName(insp?.inspectorName || currentUser?.name || '');
    setInspectorNim(insp?.inspectorNim || currentUser?.nim || '');
    setInspectorRole(insp?.inspectorRole || SUPERVISOR_ROLE_OPTIONS[1]);
    setSessionLabel(insp?.sessionLabel || SESSION_DAY_OPTIONS[0]);
    setMitraLocation(insp?.mitraLocation || activeProker.location || '');
    setRundownAccuracy(insp?.rundownAccuracy || 'On-Time');
    setSopCompliance(insp?.sopCompliance || 'Sangat Patuh');
    const pesertaInit = insp?.realisasiPeserta ?? activeProker.realisasiPeserta ?? activeProker.targetPeserta ?? 0;
    setRealisasiPeserta(String(pesertaInit));
    setHighlights(insp?.highlights || '');
    setObstacles(Array.isArray(insp?.obstacles) ? insp.obstacles : []);
    setBudgetOrScheduleChanges(insp?.budgetOrScheduleChanges || '');
    setEvidencePhotoUrl(insp?.evidencePhotoUrl || '');
    setEvidenceVideoUrl(insp?.evidenceVideoUrl || '');
    setInspectionNotes(insp?.inspectionNotes || '');
    setInspectionFeedback(null);

    const existingAudit = activeProker.lpj?.auditDetails;
    const defaultRatio = activeProker.status === 'lpj_overdue' ? 0.5 : 0.75;
    setQuestionAnswers(buildInitialQuestionAnswers(existingAudit, defaultRatio));

    const danaInit = activeProker.realisasiDana ?? activeProker.rab ?? 0;
    setRealisasiDana(Number(danaInit).toLocaleString('id-ID'));
    setCatatanDPM(existingAudit?.catatanDPM || '');
    setAuditFeedback(null);
  }, [activeProker?.id]);

  const scores = useMemo(() => computeAllScoresFromAnswers(questionAnswers), [questionAnswers]);
  const summary = useMemo(() => calculateAuditSummary(scores), [scores]);
  const lpjSchedule = useMemo(
    () => buildLpjSchedule(activeProker?.endDate || activeProker?.startDate),
    [activeProker?.endDate, activeProker?.startDate]
  );

  const toggleObstacle = (item) => {
    setObstacles((prev) => {
      if (item === 'Tidak ada kendala') {
        return prev.includes(item) ? [] : [item];
      }
      const withoutNone = prev.filter((x) => x !== 'Tidak ada kendala');
      return withoutNone.includes(item)
        ? withoutNone.filter((x) => x !== item)
        : [...withoutNone, item];
    });
  };

  const numericRealisasiDana = Number(String(realisasiDana).replace(/\D/g, '')) || 0;
  const rabAwal = Number(activeProker?.rab) || 0;
  const selisihDana = rabAwal - numericRealisasiDana;
  const isDefisit = numericRealisasiDana > rabAwal;

  if (!canAudit) {
    return (
      <div className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-soft text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-extrabold text-slate-900">Akses Terbatas</h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Form pengawasan dan penilaian hanya dapat diisi oleh Komisi Pengawasan dan Wakil Ketua Umum DPM.
        </p>
      </div>
    );
  }

  const handleRealisasiDanaChange = (e) => {
    const raw = e.target.value.replace(/\D/g, '');
    setRealisasiDana(raw ? Number(raw).toLocaleString('id-ID') : '');
  };

  const handleSetAllRatios = (ratio) => {
    setQuestionAnswers(buildInitialQuestionAnswers(null, ratio));
  };

  const handleChangeAnswer = (qId, ratio) => {
    setQuestionAnswers((prev) => ({ ...prev, [qId]: ratio }));
  };

  const handleSaveInspection = (e) => {
    e.preventDefault();
    if (!activeProker) return;

    const rateStatus = inspectionRateLimit.check();
    if (!rateStatus.allowed) {
      setInspectionFeedback({ type: 'error', text: rateStatus.message });
      return;
    }

    const result = saveInspection(activeProker.id, {
      inspectorName,
      inspectorNim,
      inspectorRole,
      sessionLabel,
      mitraLocation,
      rundownAccuracy,
      sopCompliance,
      realisasiPeserta: realisasiPeserta === '' ? activeProker.targetPeserta : Number(realisasiPeserta),
      highlights,
      obstacles,
      budgetOrScheduleChanges,
      evidencePhotoUrl,
      evidenceVideoUrl,
      inspectionNotes,
    });

    if (result?.success === false) {
      setInspectionFeedback({ type: 'error', text: result.error || 'Gagal menyimpan catatan pengawasan proker.' });
      return;
    }

    inspectionRateLimit.recordAttempt();
    setInspectionFeedback({
      type: 'success',
      text: `Pengawasan proker untuk "${activeProker.title}" berhasil disimpan.`,
    });
  };

  const handleSaveAudit = (e) => {
    e.preventDefault();
    if (!activeProker) return;

    const rateStatus = auditRateLimit.check();
    if (!rateStatus.allowed) {
      setAuditFeedback({ type: 'error', text: rateStatus.message });
      return;
    }

    const result = auditLPJ(activeProker.id, {
      ...scores,
      questionAnswers,
      realisasiDana: numericRealisasiDana,
      realisasiPeserta: realisasiPeserta === '' ? activeProker.targetPeserta : Number(realisasiPeserta),
      catatanDPM: catatanDPM.trim() || 'Penilaian pengawasan telah disahkan oleh Komisi Pengawasan DPM Fasilkom UMB.',
    });

    if (result?.success === false) {
      setAuditFeedback({ type: 'error', text: result.error || 'Gagal menyimpan penilaian pengawasan.' });
      return;
    }

    auditRateLimit.recordAttempt();
    setAuditFeedback({
      type: 'success',
      text: `Penilaian "${activeProker.title}" disahkan dengan skor ${summary.totalScore}% (${summary.predikat}).`,
    });
  };

  return (
    <div className="space-y-4 overflow-x-clip w-full max-w-full">
      {/* Unified Control Bar: Pemilih Ormawa & Program Kerja */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-extrabold text-slate-950 tracking-tight">
              Form Pengawasan &amp; Penilaian
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih program kerja untuk mencatat inspeksi lapangan Hari-H dan penilaian 5 pilar (20% per pilar).
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold tabular-nums">
              5 Pilar × 20% = 100%
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200/80 text-[11px] font-bold tabular-nums">
              {TOTAL_AUDIT_QUESTIONS} Pertanyaan Berbobot
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 grid-flow-dense gap-4">
          <div className="md:col-span-4">
            <label className="text-[11px] font-bold text-slate-700 block mb-1.5">
              Filter Ormawa
            </label>
            <DropdownSelect
              value={selectedOrmawaId}
              onChange={(val) => setSelectedOrmawaId(val)}
              placeholder="Pilih ormawa"
              options={[
                { value: 'all', label: 'Semua Ormawa', badge: `${prokers.length} proker` },
                ...ormawas.map((o) => ({
                  value: o.id,
                  label: o.shortName,
                  badge: `${prokers.filter((p) => p.ormawaId === o.id).length} proker`,
                })),
              ]}
              triggerClassName="min-h-[44px] bg-slate-50/80"
            />
          </div>

          <div className="md:col-span-8">
            <label className="text-[11px] font-bold text-slate-700 block mb-1.5">
              Pilih Program Kerja
            </label>
            <DropdownSelect
              value={selectedProkerId}
              onChange={(val) => setSelectedProkerId(val)}
              disabled={filteredProkers.length === 0}
              placeholder="Belum ada program kerja untuk filter ini"
              options={filteredProkers.map((p) => {
                const o = ormawas.find((item) => item.id === p.ormawaId);
                return {
                  value: p.id,
                  label: `[${o?.shortName || p.ormawaId.toUpperCase()}] ${p.title}`,
                  badge: p.lpj?.auditDetails ? 'Sudah Dinilai' : 'Menunggu',
                };
              })}
              triggerClassName="min-h-[44px] bg-slate-50/80"
            />
          </div>
        </div>

        {activeProker && (
          <div className="p-3.5 sm:p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 p-1 shrink-0 flex items-center justify-center">
                {activeOrmawa?.logo ? (
                  <img src={activeOrmawa.logo} alt={activeOrmawa.name} className="w-full h-full object-contain" />
                ) : (
                  <Building2 className="w-4 h-4 text-slate-400" />
                )}
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 truncate">
                  {activeProker.title}
                </h3>
                <p className="text-[11px] text-slate-500 flex items-center gap-1.5 flex-wrap mt-0.5">
                  <span className="font-semibold text-slate-700">
                    {activeOrmawa?.name || activeProker.ormawaId.toUpperCase()}
                  </span>
                  <span className="text-slate-300">/</span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    {formatDateRange(activeProker.startDate, activeProker.endDate)}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <span
                className={`text-[10px] font-bold px-2.5 py-1 rounded-md border ${
                  activeProker.inspection?.inspected
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {activeProker.inspection?.inspected ? 'Sudah Diinspeksi' : 'Belum Diinspeksi'}
              </span>
              <span
                className={`text-[10px] font-bold px-2.5 py-1 rounded-md border ${
                  activeProker.lpj?.auditDetails
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}
              >
                {activeProker.lpj?.auditDetails ? 'Sudah Dinilai' : 'Menunggu Penilaian'}
              </span>
            </div>
          </div>
        )}
      </div>

      {!activeProker ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
            {/* Kolom Kiri: Pesan Utama & Aksi */}
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
              <div className="w-11 h-11 rounded-xl bg-red-50 text-red-600 border border-red-100 flex items-center justify-center mb-4">
                <ClipboardCheck className="w-5 h-5" />
              </div>

              <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                Belum ada program kerja untuk dinilai
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 leading-relaxed mt-1.5 max-w-md">
                {selectedOrmawaId === 'all'
                  ? 'Tambahkan minimal satu program kerja ormawa agar inspeksi lapangan dan penilaian 5 pilar langsung aktif.'
                  : 'Ormawa yang dipilih belum memiliki program kerja. Tampilkan semua ormawa atau tambahkan program kerja baru.'}
              </p>

              <div className="flex items-center gap-2.5 flex-wrap mt-6">
                {canAddProker && onOpenAddProker && (
                  <button
                    type="button"
                    onClick={onOpenAddProker}
                    className="min-h-[42px] px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 shadow-2xs active:scale-[0.98]"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Program Kerja</span>
                  </button>
                )}
                {selectedOrmawaId !== 'all' && (
                  <button
                    type="button"
                    onClick={() => setSelectedOrmawaId('all')}
                    className="min-h-[42px] px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <span>Tampilkan Semua Ormawa</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Kolom Kanan: Alur Pengisian Ringkas (Vertical Stepper) */}
            <div className="lg:col-span-5 bg-slate-50/70 p-6 sm:p-7 flex flex-col justify-center">
              <div className="mb-4">
                <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                  Alur Pengisian
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Tiga langkah setelah program kerja terdaftar.
                </p>
              </div>

              <ol className="relative space-y-4">
                <span
                  aria-hidden="true"
                  className="absolute left-[13px] top-3 bottom-3 w-px bg-slate-200"
                />

                <li className="relative flex items-start gap-3.5">
                  <span className="relative z-10 w-7 h-7 rounded-full bg-white border border-slate-300 text-slate-700 text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums shadow-2xs">
                    1
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <p className="text-xs font-bold text-slate-900">Tambahkan Program Kerja</p>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                      Oleh Ketua, Wakil, Sekretaris, atau Komisi Pengawasan.
                    </p>
                  </div>
                </li>

                <li className="relative flex items-start gap-3.5">
                  <span className="relative z-10 w-7 h-7 rounded-full bg-white border border-slate-300 text-slate-700 text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums shadow-2xs">
                    2
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <p className="text-xs font-bold text-slate-900">Catat Pengawasan Proker</p>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                      Ketepatan rundown, SOP, kehadiran peserta, dan temuan.
                    </p>
                  </div>
                </li>

                <li className="relative flex items-start gap-3.5">
                  <span className="relative z-10 w-7 h-7 rounded-full bg-red-50 border border-red-200 text-red-600 text-[11px] font-bold flex items-center justify-center shrink-0 tabular-nums shadow-2xs">
                    3
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <p className="text-xs font-bold text-slate-900">Isi 5 Pilar Berbobot (20% × 5 = 100%)</p>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                      20 pertanyaan berbobot otomatis menghitung skor akhir, rapor, dan BAP.
                    </p>
                  </div>
                </li>
              </ol>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 grid-flow-dense gap-4 items-start">
          {/* Kolom Kiri: Ringkasan Skor & Form Inspeksi Hari-H */}
          <div className="lg:col-span-5 space-y-4">
            {/* Live Score Summary */}
            <div className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-soft space-y-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-16 h-16 rounded-2xl bg-slate-900 text-white border-2 ${summary.category.heroBorderCls} flex flex-col items-center justify-center shrink-0`}
                  >
                    <span className="text-xl font-black tabular-nums leading-none">
                      {summary.totalScore}%
                    </span>
                    <span className="text-[9px] font-bold text-slate-400 uppercase mt-1">
                      / 100%
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      Predikat Akhir
                    </span>
                    <span
                      className={`inline-block mt-1 text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${summary.category.badgeCls}`}
                    >
                      {summary.predikat}
                    </span>
                    <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                      Akumulasi 5 pilar (20% per pilar)
                    </p>
                  </div>
                </div>
              </div>

              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${summary.category.barCls}`}
                  style={{ width: `${summary.totalScore}%` }}
                />
              </div>
            </div>

            {/* Form Inspeksi Lapangan (Hari-H) */}
            <form
              onSubmit={handleSaveInspection}
              className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-soft space-y-3.5"
            >
              <div className="flex items-center gap-2.5 pb-2.5 border-b border-slate-100">
                <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <ClipboardCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-extrabold text-slate-900">
                    Pengawasan Proker (Hari-H)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Catatan pelaksanaan kegiatan di lokasi
                  </p>
                </div>
              </div>

              {inspectionFeedback && (
                <div
                  role="status"
                  className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
                    inspectionFeedback.type === 'success'
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-rose-50 text-rose-800 border-rose-200'
                  }`}
                >
                  {inspectionFeedback.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{inspectionFeedback.text}</span>
                </div>
              )}

              <div className="space-y-3">
                {/* Bagian 1: Identitas Pengawasan (Referensi Google Form KPI) */}
                <div className="p-3 rounded-2xl bg-slate-50/70 border border-slate-200/70 space-y-2.5">
                  <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block">
                    Identitas Pengawasan
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="inspector-name" className="text-[11px] font-bold text-slate-600 block mb-1">
                        Nama Pengawas
                      </label>
                      <input
                        id="inspector-name"
                        type="text"
                        value={inspectorName}
                        onChange={(e) => setInspectorName(e.target.value)}
                        placeholder="Nama lengkap"
                        className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                      />
                    </div>
                    <div>
                      <label htmlFor="inspector-nim" className="text-[11px] font-bold text-slate-600 block mb-1">
                        NIM Pengawas
                      </label>
                      <input
                        id="inspector-nim"
                        type="text"
                        inputMode="numeric"
                        value={inspectorNim}
                        onChange={(e) => setInspectorNim(e.target.value)}
                        placeholder="Contoh: 41822010001"
                        className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800 tabular-nums focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <span className="text-[11px] font-bold text-slate-600 block mb-1">
                        Peran Pengawas
                      </span>
                      <DropdownSelect
                        value={inspectorRole}
                        onChange={(val) => setInspectorRole(val)}
                        options={SUPERVISOR_ROLE_OPTIONS.map((opt) => ({ value: opt, label: opt }))}
                        triggerClassName="min-h-[40px] bg-white text-xs"
                      />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold text-slate-600 block mb-1">
                        Hari / Sesi
                      </span>
                      <DropdownSelect
                        value={sessionLabel}
                        onChange={(val) => setSessionLabel(val)}
                        options={SESSION_DAY_OPTIONS.map((opt) => ({ value: opt, label: opt }))}
                        triggerClassName="min-h-[40px] bg-white text-xs"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="mitra-location" className="text-[11px] font-bold text-slate-600 block mb-1">
                      Lokasi / Mitra Sasaran (Opsional)
                    </label>
                    <input
                      id="mitra-location"
                      type="text"
                      value={mitraLocation}
                      onChange={(e) => setMitraLocation(e.target.value)}
                      placeholder="Contoh: Nama desa, sekolah, atau instansi mitra"
                      className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    Ketepatan Waktu Rundown
                  </label>
                  <DropdownSelect
                    value={rundownAccuracy}
                    onChange={(val) => setRundownAccuracy(val)}
                    options={RUNDOWN_ACCURACY_OPTIONS.map((opt) => ({ value: opt, label: opt }))}
                  />
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-600 block mb-1">
                    Kepatuhan SOP Lapangan
                  </label>
                  <DropdownSelect
                    value={sopCompliance}
                    onChange={(val) => setSopCompliance(val)}
                    options={SOP_COMPLIANCE_OPTIONS.map((opt) => ({ value: opt, label: opt }))}
                  />
                </div>

                <div>
                  <label htmlFor="realisasi-peserta" className="text-[11px] font-bold text-slate-600 block mb-1">
                    Realisasi Kehadiran Peserta (Target: {activeProker.targetPeserta || 0})
                  </label>
                  <input
                    id="realisasi-peserta"
                    type="number"
                    min="0"
                    value={realisasiPeserta}
                    onChange={(e) => setRealisasiPeserta(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 tabular-nums focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition"
                  />
                </div>

                <div>
                  <label htmlFor="highlights-notes" className="text-[11px] font-bold text-slate-600 block mb-1">
                    Hal Paling Baik / Menonjol
                  </label>
                  <textarea
                    id="highlights-notes"
                    rows={2}
                    value={highlights}
                    onChange={(e) => setHighlights(e.target.value)}
                    placeholder="Aspek positif atau capaian terbaik saat pelaksanaan acara..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition resize-none"
                  />
                </div>

                <div>
                  <span className="text-[11px] font-bold text-slate-600 block mb-1.5">
                    Kendala Ditemukan di Lapangan
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {FIELD_OBSTACLE_OPTIONS.map((opt) => {
                      const active = obstacles.includes(opt);
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => toggleObstacle(opt)}
                          className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                            active
                              ? opt === 'Tidak ada kendala'
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : 'bg-rose-600 text-white border-rose-600'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="inspection-notes" className="text-[11px] font-bold text-slate-600 block mb-1">
                    Detail Kendala &amp; Catatan Temuan LHP
                  </label>
                  <textarea
                    id="inspection-notes"
                    rows={2}
                    value={inspectionNotes}
                    onChange={(e) => setInspectionNotes(e.target.value)}
                    placeholder="Jelaskan secara singkat detail kendala yang dipilih (jika ada)..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition resize-none"
                  />
                </div>

                <div>
                  <label htmlFor="budget-changes" className="text-[11px] font-bold text-slate-600 block mb-1">
                    Perubahan Pengeluaran / Agenda Dadakan
                  </label>
                  <textarea
                    id="budget-changes"
                    rows={2}
                    value={budgetOrScheduleChanges}
                    onChange={(e) => setBudgetOrScheduleChanges(e.target.value)}
                    placeholder="Sebutkan bila ada perubahan di luar proposal awal..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition resize-none"
                  />
                </div>

                {/* Bagian 4: Lampiran Bukti (Google Drive) */}
                <div className="p-3 rounded-2xl bg-slate-50/70 border border-slate-200/70 space-y-2.5">
                  <div className="flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                      Lampiran Bukti (Google Drive)
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 leading-relaxed">
                    Pastikan izin tautan disetel ke <strong>Siapa saja yang memiliki link (Pelihat)</strong>.
                  </p>
                  <input
                    type="url"
                    value={evidencePhotoUrl}
                    onChange={(e) => setEvidencePhotoUrl(e.target.value)}
                    placeholder="Tautan Bukti Foto (https://drive.google.com/...)"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                  />
                  <input
                    type="url"
                    value={evidenceVideoUrl}
                    onChange={(e) => setEvidenceVideoUrl(e.target.value)}
                    placeholder="Tautan Bukti Video - Opsional (https://drive.google.com/...)"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 active:scale-[0.98]"
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>Simpan Pengawasan Proker</span>
              </button>
            </form>
          </div>

          {/* Kolom Kanan: Form Penilaian 5 Pilar */}
          <form
            onSubmit={handleSaveAudit}
            className="lg:col-span-7 bg-white rounded-3xl p-4 sm:p-5 border border-slate-200/80 shadow-soft space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-red-50 text-red-600 border border-red-200/60 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs sm:text-sm font-extrabold text-slate-900">
                    Penilaian 5 Pilar Berbobot (20% × 5)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {TOTAL_AUDIT_QUESTIONS} pertanyaan berbobot (4 per pilar). Klik pilar untuk mengisi.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => handleSetAllRatios(0.5)}
                  className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition cursor-pointer"
                >
                  Semua 50%
                </button>
                <button
                  type="button"
                  onClick={() => handleSetAllRatios(0.75)}
                  className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-sky-50 text-sky-700 border border-sky-200 hover:bg-sky-100 transition cursor-pointer"
                >
                  Semua 75%
                </button>
                <button
                  type="button"
                  onClick={() => handleSetAllRatios(1)}
                  className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition cursor-pointer"
                >
                  Semua 100%
                </button>
              </div>
            </div>

            <WeightedPillarAccordion
              answers={questionAnswers}
              onChangeAnswer={handleChangeAnswer}
              targetPeserta={activeProker.targetPeserta || 0}
              realisasiPeserta={realisasiPeserta || 0}
            />

            {/* Realisasi Dana & Catatan */}
            <div className="pt-2 border-t border-slate-100 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="realisasi-dana-form" className="text-[11px] font-bold text-slate-600 block mb-1">
                    Realisasi Dana (Rp)
                  </label>
                  <input
                    id="realisasi-dana-form"
                    type="text"
                    inputMode="numeric"
                    value={realisasiDana}
                    onChange={handleRealisasiDanaChange}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-900 tabular-nums focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition"
                  />
                </div>
                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 flex flex-col justify-center">
                  <span className="text-[10px] font-bold text-slate-400">
                    RAB: {formatRupiah(rabAwal)}
                  </span>
                  <span className={`text-xs font-extrabold tabular-nums mt-0.5 ${isDefisit ? 'text-rose-700' : 'text-emerald-700'}`}>
                    {isDefisit ? `Defisit ${formatRupiah(Math.abs(selisihDana))}` : `Sisa / Efisien ${formatRupiah(selisihDana)}`}
                  </span>
                </div>
              </div>

              {lpjSchedule && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                  <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider block">
                    Jadwal Pengawalan LPJ Otomatis
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {lpjSchedule.map((item) => (
                      <div key={item.label} className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200/70">
                        <span className="text-[10px] text-slate-500 block">{item.label}</span>
                        <strong className="text-[11px] font-bold text-slate-900 tabular-nums">{item.date}</strong>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="catatan-pengawasan" className="text-[11px] font-bold text-slate-600 block mb-1.5">
                  Catatan &amp; Rekomendasi Pengawasan
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {RECOMMENDATION_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCatatanDPM(preset)}
                      className="text-[10px] font-medium bg-slate-50 hover:bg-red-50 hover:text-red-700 text-slate-600 px-2.5 py-1 rounded-lg border border-slate-200/70 transition cursor-pointer text-left"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <textarea
                  id="catatan-pengawasan"
                  rows={3}
                  value={catatanDPM}
                  onChange={(e) => setCatatanDPM(e.target.value)}
                  placeholder="Tuliskan ringkasan evaluasi, catatan revisi, atau apresiasi..."
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition resize-none"
                />
              </div>
            </div>

            {auditFeedback && (
              <div
                role="status"
                className={`p-3 rounded-xl border text-xs font-medium flex items-center gap-2 ${
                  auditFeedback.type === 'success'
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}
              >
                {auditFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span>{auditFeedback.text}</span>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-1">
              {activeProker.lpj?.auditDetails && onPrintDoc && (
                <button
                  type="button"
                  onClick={() =>
                    onPrintDoc({
                      type: 'audit',
                      ...activeProker,
                      ormawaName: activeOrmawa?.name,
                    })
                  }
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Printer className="w-4 h-4 text-amber-500" />
                  <span>Cetak Berita Acara</span>
                </button>
              )}

              <button
                type="submit"
                className="min-h-[44px] px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs transition cursor-pointer flex items-center justify-center gap-1.5 active:scale-[0.98]"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Simpan &amp; Sahkan Penilaian</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
