import React, { useState, useEffect } from 'react';
import { useStore } from '@/store/useStore';
import { useShallow } from 'zustand/react/shallow';
import { 
  X, 
  UploadCloud, 
  AlertTriangle, 
  FileText, 
  Clock, 
  CheckCircle2, 
  Coins, 
  ShieldCheck, 
  Download,
  TrendingDown,
  TrendingUp,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { formatRupiah, formatDateRange } from '@/utils/formatters';
import { canAuditProker } from '@/utils/permissions';
import {
  AUDIT_PILLARS,
  TOTAL_AUDIT_QUESTIONS,
  buildInitialQuestionAnswers,
  computeAllScoresFromAnswers,
  calculateAuditSummary,
} from '@/utils/auditScoring';
import { storageService } from '@/services/storageService';
import { parseProposalOrLpjFile } from '@/utils/documentTemplateParser';
import DetectedDocumentPreview from '@/components/shared/DetectedDocumentPreview';
import WeightedPillarAccordion from './WeightedPillarAccordion';

export default function AuditLPJModal({ isOpen, onClose, proker }) {
  const { auditLPJ, uploadLPJ, updateProkerDetails, ormawas, currentUser } = useStore(useShallow(state => ({ 
    auditLPJ: state.auditLPJ, 
    uploadLPJ: state.uploadLPJ,
    updateProkerDetails: state.updateProkerDetails,
    ormawas: state.ormawas,
    currentUser: state.currentUser
  })));

  const isPublicViewer = !currentUser || currentUser?.role === 'guest' || currentUser?.role === 'civitas';
  const canAudit = !isPublicViewer && canAuditProker(currentUser?.role);
  const isGuest = !canAudit;
  const ormawa = ormawas?.find(o => o.id === proker?.ormawaId);

  const initialRealisasi = proker?.realisasiDana || proker?.rab || 0;
  const [realisasiDana, setRealisasiDana] = useState(
    initialRealisasi ? Number(initialRealisasi).toLocaleString('id-ID') : '0'
  );

  useEffect(() => {
    if (proker) {
      const initial = proker.realisasiDana || proker.rab || 0;
      setRealisasiDana(initial ? Number(initial).toLocaleString('id-ID') : '0');
    }
  }, [proker]);

  const numericRealisasi = typeof realisasiDana === 'string'
    ? Number(realisasiDana.replace(/\D/g, '')) || 0
    : Number(realisasiDana) || 0;

  const handleRealisasiChange = (e) => {
    const rawValue = e.target.value.replace(/\D/g, '');
    if (!rawValue) {
      setRealisasiDana('');
    } else {
      setRealisasiDana(Number(rawValue).toLocaleString('id-ID'));
    }
  };

  const handleSetPercentageRealisasi = (pct) => {
    const calculated = Math.round((rabAwal * pct) / 100);
    setRealisasiDana(calculated.toLocaleString('id-ID'));
  };
  
  // 5 Pilar Berbobot (20% x 5 = 100%, 20 pertanyaan)
  const existingAudit = proker?.lpj?.auditDetails;
  const defaultRatio = proker?.status === 'lpj_overdue' ? 0.5 : 0.75;
  const [questionAnswers, setQuestionAnswers] = useState(() => buildInitialQuestionAnswers(existingAudit, defaultRatio));
  const [catatanDPM, setCatatanDPM] = useState(existingAudit?.catatanDPM || '');
  const [isUploadingLPJ, setIsUploadingLPJ] = useState(false);
  const [isScanningLPJ, setIsScanningLPJ] = useState(false);
  const [detectedLpjDoc, setDetectedLpjDoc] = useState(null);
  const [includeDetectedLpjPanitia, setIncludeDetectedLpjPanitia] = useState(true);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    if (!proker) return;
    const audit = proker.lpj?.auditDetails;
    const ratioFallback = proker.status === 'lpj_overdue' ? 0.5 : 0.75;
    setQuestionAnswers(buildInitialQuestionAnswers(audit, ratioFallback));
    setCatatanDPM(audit?.catatanDPM || '');
    setDetectedLpjDoc(null);
    setIncludeDetectedLpjPanitia(true);
    setIsScanningLPJ(false);
    setActionError('');
  }, [proker?.id]);

  // Preset seluruh jawaban pertanyaan berbobot
  const handleSetAllRatios = (ratio) => {
    setQuestionAnswers(buildInitialQuestionAnswers(null, ratio));
  };

  if (!isOpen || !proker) return null;

  const lpj = proker.lpj;
  const computedScores = computeAllScoresFromAnswers(questionAnswers);
  const summary = calculateAuditSummary(computedScores);
  const totalScore = summary.totalScore;
  const predikat = summary.predikat;
  const predikatBadge = summary.category.badgeCls;
  const predikatBar = summary.category.barCls;
  const predikatText = `${predikat} (${summary.category.range})`;
  const heroScoreBg = `bg-gradient-to-br from-slate-900 to-slate-800 ${summary.category.heroBorderCls}`;

  // Hitung selisih keuangan
  const rabAwal = proker.rab || 0;
  const selisihAnggaran = rabAwal - numericRealisasi;
  const isDefisit = numericRealisasi > rabAwal;
  const persentaseSerapan = rabAwal > 0 ? Math.round((numericRealisasi / rabAwal) * 100) : 0;

  // Hitung status deadline LPJ (maks. 1 bulan pasca-acara)
  const today = new Date();
  const deadlineDateObj = new Date(lpj?.deadlineDate || proker.endDate);
  const isOverdue = today.getTime() > deadlineDateObj.getTime();
  const diffDays = Math.abs(Math.ceil((today.getTime() - deadlineDateObj.getTime()) / (1000 * 60 * 60 * 24)));

  const handleUploadNewLPJ = async (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024; // Maksimal 8 MB untuk dokumen LPJ
      if (file.size > MAX_FILE_SIZE_BYTES) {
        const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
        setActionError(`Ukuran berkas LPJ (${sizeMb} MB) melebihi batas maksimal 8 MB. Silakan kompresi berkas PDF terlebih dahulu.`);
        e.target.value = '';
        return;
      }

      setActionError('');
      setIsUploadingLPJ(true);
      setIsScanningLPJ(true);
      setDetectedLpjDoc(null);

      // Deteksi otomatis Rundown & Laporan Keuangan LPJ di browser
      parseProposalOrLpjFile(file)
        .then((parsed) => {
          setDetectedLpjDoc(parsed);
          if (parsed?.totalAnggaran > 0) {
            setRealisasiDana(Number(parsed.totalAnggaran).toLocaleString('id-ID'));
          }
        })
        .catch((err) => {
          setDetectedLpjDoc({
            docType: 'unknown',
            isScanned: false,
            unsupportedFormat: true,
            rundown: [],
            pemasukan: [],
            pengeluaran: [],
            kepanitiaan: [],
            validation: { status: 'none', checks: [] },
            warnings: [err?.message || 'Gagal membaca isi dokumen LPJ secara otomatis.'],
          });
        })
        .finally(() => setIsScanningLPJ(false));

      let fileInfo = {
        name: file.name,
        size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`
      };

      const uploadRes = await storageService.uploadFile(
        file, 
        'lpj-documents', 
        `${proker.ormawaId || 'general'}/2025-2026`
      );

      if (uploadRes.success) {
        fileInfo = {
          name: uploadRes.fileName,
          size: uploadRes.fileSize,
          fileUrl: uploadRes.publicUrl,
          filePath: uploadRes.filePath
        };
        uploadLPJ(proker.id, fileInfo);
      } else {
        setActionError(uploadRes.message || uploadRes.error || 'Gagal mengunggah berkas LPJ.');
      }
      setIsUploadingLPJ(false);
      e.target.value = '';
    }
  };

  const handleDownloadLPJ = () => {
    if (isPublicViewer) return;
    if (lpj?.fileUrl) {
      window.open(lpj.fileUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (lpj?.fileName) {
      const blob = new Blob([
        `LEMBAR AUDIT LPJ RESMI DPM FASILKOM\n\n` +
        `Program Kerja: ${proker.title}\n` +
        `Ormawa: ${ormawa?.name || proker.ormawaId.toUpperCase()}\n` +
        `Pelaksanaan: ${formatDateRange(proker.startDate, proker.endDate)}\n` +
        `Skor Akhir: ${totalScore}% (${predikat})\n` +
        `Realisasi Anggaran: Rp ${numericRealisasi.toLocaleString('id-ID')} (RAB: Rp ${rabAwal.toLocaleString('id-ID')})\n` +
        `Berkas: ${lpj.fileName}\n` +
        `Catatan DPM: ${catatanDPM || '-'}\n`
      ], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = lpj.fileName.endsWith('.pdf') ? lpj.fileName : `${lpj.fileName}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  const handleSaveAudit = () => {
    const result = auditLPJ(proker.id, {
      ...computedScores,
      questionAnswers,
      realisasiDana: numericRealisasi,
      catatanDPM: catatanDPM || 'Audit dan verifikasi LPJ disahkan resmi oleh Komisi Pengawasan DPM Fasilkom UMB.'
    });
    if (result?.success === false) {
      setActionError(result.error || 'Anda tidak memiliki akses untuk menyimpan penilaian.');
      return;
    }

    if (
      detectedLpjDoc &&
      (detectedLpjDoc.pengeluaran?.length > 0 ||
        detectedLpjDoc.rundown?.length > 0 ||
        detectedLpjDoc.metadata?.location ||
        (includeDetectedLpjPanitia && detectedLpjDoc.kepanitiaan?.length > 0))
    ) {
      const detailUpdates = {};
      if (detectedLpjDoc.metadata?.location?.trim()) {
        detailUpdates.location = detectedLpjDoc.metadata.location.trim();
      }
      if (detectedLpjDoc.pengeluaran?.length > 0) {
        detailUpdates.rabBreakdown = detectedLpjDoc.pengeluaran.map((item) => ({
          pos: item.pos,
          desc: item.desc || '',
          date: item.date || '',
          category: item.category || '',
          subtotal: Number(item.subtotal) || 0,
        }));
      }
      if (detectedLpjDoc.rundown?.length > 0 && (!proker.rundown || proker.rundown.length === 0)) {
        detailUpdates.rundown = detectedLpjDoc.rundown;
      }
      if (includeDetectedLpjPanitia && detectedLpjDoc.kepanitiaan?.length > 0) {
        detailUpdates.kepanitiaan = detectedLpjDoc.kepanitiaan;
      }
      if (Object.keys(detailUpdates).length > 0) {
        updateProkerDetails(proker.id, detailUpdates);
      }
    }

    onClose();
  };

  // Preset rekomendasi cepat
  const recommendationPresets = [
    'LPJ disetujui penuh dan pelaksanaan tertib.',
    'Catatan: lengkapi bukti kuitansi fisik.',
    'Evaluasi: tingkatkan kedisiplinan rundown.',
    'Rekomendasi: tingkatkan partisipasi peserta.'
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-slate-50 w-[94vw] sm:w-full max-w-5xl rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200/90 overflow-hidden max-h-[94vh] flex flex-col">
        {/* Header Modal */}
        <div className="px-4 sm:px-6 py-3 sm:py-3.5 bg-white border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-red-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <ShieldCheck className="w-4.5 h-4.5 sm:w-5 sm:h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-red-700 bg-red-50 px-2 py-0.5 rounded-md border border-red-200/70">
                  DPM FASILKOM
                </span>
                <span className="text-xs text-slate-500 font-medium">
                  Penilaian &amp; Pengesahan Audit LPJ
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 tracking-tight truncate mt-0.5">
                {proker.title}
              </h3>
              <p className="text-[10px] sm:text-[11px] text-slate-500 flex items-center gap-2 mt-0.5 flex-wrap">
                <span className="font-semibold text-slate-700">{ormawa?.name || proker.ormawaId.toUpperCase()}</span>
                <span>•</span>
                <span>{formatDateRange(proker.startDate, proker.endDate)}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[36px] min-h-[36px] rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 flex items-center justify-center transition shrink-0 cursor-pointer active:scale-95"
            title="Tutup Form"
            aria-label="Tutup form audit"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body (Scrollable) */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs max-h-[calc(94vh-130px)]">
          {actionError && (
            <div role="alert" className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{actionError}</span>
            </div>
          )}

          {isGuest && (
            <div className="p-3 rounded-2xl bg-slate-100 border border-slate-200 text-slate-700 text-xs font-medium flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-slate-500 shrink-0" />
              <span>Mode lihat saja: hanya Komisi Pengawasan dan Wakil Ketua Umum yang dapat mengisi atau mengubah penilaian.</span>
            </div>
          )}

          {/* Top Hero Banner: Score Summary & SLA status */}
          <div className="p-4 sm:p-5 rounded-3xl bg-white border border-slate-200/80 shadow-soft flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className={`w-14 h-14 sm:w-16 sm:h-16 rounded-2xl text-white flex flex-col items-center justify-center shrink-0 shadow-sm border-2 ${heroScoreBg}`}>
                <span className="text-lg sm:text-xl font-black tabular-nums leading-none tracking-tight">
                  {totalScore}%
                </span>
                <span className="text-[9px] text-slate-400 font-bold uppercase mt-1">/ 100%</span>
              </div>

              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-xs font-black px-2.5 py-0.5 rounded-xl border ${predikatBadge}`}>
                    {predikat}
                  </span>
                  <span className="text-xs font-bold text-slate-700 tabular-nums">
                    5 Pilar × 20% = 100%
                  </span>
                </div>
                <div className="w-48 sm:w-60 bg-slate-100 h-2 rounded-full overflow-hidden mt-2 border border-slate-200/70">
                  <div 
                    className={`h-full rounded-full transition-all duration-300 ${predikatBar}`}
                    style={{ width: `${Math.min(100, Math.max(0, totalScore))}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Status Deadline Kepatuhan LPJ */}
            <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200/80 self-start md:self-auto">
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${isOverdue ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                {isOverdue ? <AlertTriangle className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
              </div>
              <div className="min-w-0 text-[11px]">
                <span className="font-bold text-slate-800 block">
                  {isOverdue ? 'Status LPJ: Terlambat' : 'Status LPJ: Tepat Waktu'}
                </span>
                <span className="text-slate-500">
                  Tenggat: {lpj?.deadlineDate || '1 bulan pasca-acara'}
                  {isOverdue && <strong className="text-rose-600 ml-1">(+{diffDays} hari)</strong>}
                </span>
              </div>
            </div>
          </div>

          {/* 2-Column Responsive Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            
            {/* Kolom Kiri: Berkas, Keuangan & Rekomendasi (5 Kolom) */}
            <div className="lg:col-span-5 space-y-4">
              
              {/* Card 1: Dokumen Berkas LPJ */}
              <div className="p-4 rounded-3xl bg-white border border-slate-200/80 shadow-soft space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-red-50 text-red-600 flex items-center justify-center border border-red-200/60">
                      <FileText className="w-3.5 h-3.5" />
                    </div>
                    <h4 className="font-extrabold text-slate-900 text-xs">Dokumen Berkas LPJ</h4>
                  </div>
                  {lpj?.fileName ? (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      Terlampir
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                      Belum Ada
                    </span>
                  )}
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/70">
                  <p className="font-bold text-slate-900 text-xs truncate" title={lpj?.fileName}>
                    {lpj?.fileName || 'Belum Ada Berkas LPJ'}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    {lpj?.fileName ? `Diunggah: ${lpj.uploadDate} • Ukuran: ${lpj.fileSize}` : 'Ormawa belum melampirkan berkas LPJ resmi'}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-0.5">
                  {!isGuest && (
                    <label className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold text-xs rounded-xl transition cursor-pointer active:scale-95 text-center ${isUploadingLPJ ? 'opacity-60 cursor-not-allowed' : ''}`}>
                      {isUploadingLPJ ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <UploadCloud className="w-3.5 h-3.5" />
                      )}
                      <span>{isUploadingLPJ ? 'Mengunggah...' : (lpj?.fileName ? 'Ganti LPJ' : 'Unggah LPJ')}</span>
                      <input 
                        type="file" 
                        accept=".pdf,.docx" 
                        disabled={isUploadingLPJ} 
                        onChange={handleUploadNewLPJ} 
                        className="hidden" 
                      />
                    </label>
                  )}
                  {lpj?.fileName && !isPublicViewer && (
                    <button
                      type="button"
                      onClick={handleDownloadLPJ}
                      className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs rounded-xl transition cursor-pointer flex items-center gap-1.5 shadow-2xs"
                      title="Unduh Berkas LPJ"
                    >
                      <Download className="w-3.5 h-3.5 text-slate-500" />
                      <span>Unduh</span>
                    </button>
                  )}
                  {lpj?.fileName && isPublicViewer && (
                    <span className="px-3 py-2 bg-slate-100 border border-slate-200 text-slate-500 font-bold text-[11px] rounded-xl">
                      Berkas Khusus Pengurus
                    </span>
                  )}
                </div>

                {isScanningLPJ && (
                  <div className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 text-[11px] font-medium flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-500 shrink-0" />
                    <span>Mendeteksi Realisasi Keuangan &amp; Rundown LPJ...</span>
                  </div>
                )}

                {!isScanningLPJ && detectedLpjDoc && (
                  <DetectedDocumentPreview
                    detected={detectedLpjDoc}
                    comparisonBudget={rabAwal}
                    onUpdateRundown={(nextRundown) =>
                      setDetectedLpjDoc((prev) => (prev ? { ...prev, rundown: nextRundown } : prev))
                    }
                    onUpdatePengeluaran={(nextPengeluaran) => {
                      setDetectedLpjDoc((prev) =>
                        prev ? { ...prev, pengeluaran: nextPengeluaran } : prev
                      );
                      const sum = nextPengeluaran.reduce((acc, item) => acc + (Number(item.subtotal) || 0), 0);
                      setRealisasiDana(sum.toLocaleString('id-ID'));
                    }}
                    onUpdatePanitia={(nextPanitia) =>
                      setDetectedLpjDoc((prev) =>
                        prev ? { ...prev, kepanitiaan: nextPanitia } : prev
                      )
                    }
                    includePanitia={includeDetectedLpjPanitia}
                    onToggleIncludePanitia={setIncludeDetectedLpjPanitia}
                  />
                )}
              </div>

              {/* Card 2: Akuntabilitas Keuangan vs RAB */}
              <div className="p-4 rounded-3xl bg-white border border-slate-200/80 shadow-soft space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200/60">
                      <Coins className="w-3.5 h-3.5" />
                    </div>
                    <h4 className="font-extrabold text-slate-900 text-xs">Realisasi Anggaran</h4>
                  </div>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    isDefisit 
                      ? 'bg-rose-50 text-rose-700 border-rose-200' 
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}>
                    {isDefisit ? 'Defisit' : 'Hemat / Sesuai'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200/70">
                    <span className="text-[10px] text-slate-400 font-medium block">RAB Awal</span>
                    <strong className="text-slate-900 font-extrabold text-xs block mt-0.5 truncate">
                      {formatRupiah(rabAwal)}
                    </strong>
                  </div>
                  <div className="p-2.5 rounded-2xl bg-slate-50 border border-slate-200/70">
                    <span className="text-[10px] text-slate-400 font-medium block">Realisasi Kas</span>
                    <strong className="text-red-700 font-extrabold text-xs block mt-0.5 truncate">
                      {formatRupiah(numericRealisasi)}
                    </strong>
                  </div>
                </div>

                {/* Status Selisih */}
                <div className={`p-2 rounded-xl text-[11px] font-semibold flex items-center justify-between border ${
                  isDefisit 
                    ? 'bg-rose-50 text-rose-700 border-rose-100' 
                    : 'bg-emerald-50 text-emerald-700 border-emerald-100'
                }`}>
                  <span className="flex items-center gap-1">
                    {isDefisit ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                    <span>{isDefisit ? 'Defisit Anggaran:' : 'Efisiensi / Sisa Dana:'}</span>
                  </span>
                  <strong className="font-bold">
                    {isDefisit ? `+${formatRupiah(Math.abs(selisihAnggaran))}` : formatRupiah(selisihAnggaran)}
                  </strong>
                </div>

                {/* Input Realisasi Kas */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-slate-700">
                      Input Realisasi Kas Riil:
                    </label>
                    {!isGuest && rabAwal > 0 && (
                      <div className="flex items-center gap-1">
                        {[100, 90, 80].map(pct => (
                          <button
                            key={pct}
                            type="button"
                            onClick={() => handleSetPercentageRealisasi(pct)}
                            className="px-1.5 py-0.5 text-[9px] font-bold bg-slate-100 hover:bg-red-50 hover:text-red-700 rounded transition cursor-pointer text-slate-600"
                          >
                            {pct}%
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  {isGuest ? (
                    <div className="p-2.5 bg-slate-100 rounded-xl font-bold text-slate-800">
                      {formatRupiah(numericRealisasi)}
                    </div>
                  ) : (
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">Rp</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={realisasiDana}
                        onChange={handleRealisasiChange}
                        placeholder="0"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs font-bold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition shadow-2xs"
                      />
                    </div>
                  )}
                </div>

                {/* Progress bar serapan */}
                <div>
                  <div className="flex items-center justify-between text-[10px] text-slate-500 font-medium mb-1">
                    <span>Tingkat Serapan</span>
                    <span className="font-bold text-slate-800">{persentaseSerapan}%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-300 ${isDefisit ? 'bg-rose-500' : 'bg-emerald-500'}`}
                      style={{ width: `${Math.min(100, persentaseSerapan)}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Card 3: Rekomendasi Pengawasan DPM */}
              <div className="p-4 rounded-3xl bg-white border border-slate-200/80 shadow-soft space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="font-extrabold text-slate-900 text-xs block">
                    Catatan &amp; Arahan Evaluasi
                  </label>
                  <span className="text-[10px] text-slate-400 font-medium">Catatan DPM</span>
                </div>

                {!isGuest && (
                  <div className="flex flex-wrap gap-1">
                    {recommendationPresets.map((rec, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCatatanDPM(rec)}
                        className="text-[10px] font-medium bg-slate-50 hover:bg-red-50 hover:text-red-700 text-slate-600 px-2 py-1 rounded-lg border border-slate-200/70 transition cursor-pointer text-left"
                      >
                        {rec}
                      </button>
                    ))}
                  </div>
                )}

                <textarea
                  rows={3}
                  value={catatanDPM}
                  onChange={(e) => setCatatanDPM(e.target.value)}
                  readOnly={isGuest}
                  disabled={isGuest}
                  placeholder={isGuest ? 'Tidak ada catatan DPM.' : 'Catatan hasil audit dan evaluasi proker ormawa...'}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-slate-800 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition resize-none disabled:opacity-80"
                />
              </div>

            </div>

            {/* Kolom Kanan: 5 Pilar Mutu Audit DPM (7 Kolom) */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between gap-2 px-1 flex-wrap">
                <div>
                  <h4 className="font-extrabold text-slate-900 text-sm">5 Pilar Berbobot (20% × 5)</h4>
                  <p className="text-[11px] text-slate-500">
                    {isPublicViewer
                      ? 'Ringkasan capaian skor per pilar penilaian'
                      : `${TOTAL_AUDIT_QUESTIONS} pertanyaan berbobot (4 per pilar)`}
                  </p>
                </div>
                {!isGuest && (
                  <div className="flex items-center gap-1.5">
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
                )}
              </div>

              {isPublicViewer ? (
                <div className="space-y-2.5">
                  {AUDIT_PILLARS.map((pillar) => {
                    const pillarScore = computedScores[pillar.key] ?? 0;
                    const pctWidth = Math.min(100, Math.max(0, (pillarScore / 20) * 100));
                    return (
                      <div
                        key={pillar.key}
                        className="rounded-2xl border border-slate-200/80 bg-white p-3 sm:p-3.5 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-[10px] font-extrabold text-red-700 bg-red-50 border border-red-200/80 px-1.5 py-0.5 rounded-md tabular-nums">
                                Pilar {pillar.no}
                              </span>
                              <h4 className="text-xs sm:text-[13px] font-extrabold text-slate-900 leading-snug">
                                {pillar.title}
                              </h4>
                            </div>
                            <p className="text-[10px] sm:text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                              {pillar.key === 'pesertaScore'
                                ? `Realisasi: ${proker.realisasiPeserta || proker.targetPeserta || 0} dari ${proker.targetPeserta || 0} peserta • ${pillar.subtitle}`
                                : pillar.subtitle}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="text-xs sm:text-sm font-black text-slate-900 tabular-nums block leading-none">
                              {pillarScore}%
                            </span>
                            <span className="text-[9px] font-semibold text-slate-400 tabular-nums">
                              dari 20%
                            </span>
                          </div>
                        </div>
                        <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-red-600 rounded-full transition-all duration-300"
                            style={{ width: `${pctWidth}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <WeightedPillarAccordion
                  answers={questionAnswers}
                  onChangeAnswer={(qId, ratio) => setQuestionAnswers((prev) => ({ ...prev, [qId]: ratio }))}
                  disabled={isGuest}
                  targetPeserta={proker.targetPeserta || 0}
                  realisasiPeserta={proker.realisasiPeserta || proker.targetPeserta || 0}
                />
              )}
            </div>

          </div>
        </div>

        {/* Footer Modal */}
        <div className="px-4 sm:px-6 py-3 sm:py-3.5 bg-white border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3 shrink-0">
          <div className="text-[11px] sm:text-xs text-slate-500 font-medium tabular-nums">
            Skor Akhir: <strong className="text-slate-900 font-extrabold">{totalScore}%</strong> • Predikat: <strong className="text-slate-900 font-extrabold">{predikatText}</strong>
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-initial min-h-[44px] sm:min-h-[38px] px-4 py-2 rounded-xl border border-slate-200 bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 transition cursor-pointer text-center flex items-center justify-center active:scale-95"
            >
              Batal
            </button>
            {!isGuest && (
              <button
                type="button"
                onClick={handleSaveAudit}
                className="flex-1 sm:flex-initial min-h-[44px] sm:min-h-[38px] px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-xs hover:shadow transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4 text-white" />
                <span>Simpan &amp; Sahkan Audit</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
