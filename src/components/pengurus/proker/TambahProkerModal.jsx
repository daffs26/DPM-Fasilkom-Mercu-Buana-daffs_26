import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useStore } from '@/store/useStore';
import { useShallow } from 'zustand/react/shallow';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import DatePickerDropdown from '@/components/ui/date-picker-dropdown';
import { RATE_LIMIT_POLICIES } from '@/utils/rateLimiter';
import { useRateLimit } from '@/hooks/useRateLimit';
import {
  UploadCloud,
  AlertTriangle,
  AlertCircle,
  Users,
  CheckCircle2,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  Calendar,
  ListPlus,
  X,
  Loader2,
} from 'lucide-react';
import { parseProposalOrLpjFile } from '@/utils/documentTemplateParser';
import DetectedDocumentPreview from '@/components/shared/DetectedDocumentPreview';

const ROLE_SUGGESTIONS = [
  'Wakil Ketua Pelaksana',
  'Sekretaris',
  'Bendahara',
  'Koordinator Acara',
  'Humas',
  'PDD',
  'Perlengkapan',
  'Konsumsi',
  'Keamanan',
  'Anggota Panitia',
];

function formatDateYMD(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysYMD(baseYMD, days) {
  const base = baseYMD ? new Date(`${baseYMD}T00:00:00`) : new Date();
  if (Number.isNaN(base.getTime())) return '';
  base.setDate(base.getDate() + days);
  return formatDateYMD(base);
}

function diffDaysInclusive(startYMD, endYMD) {
  if (!startYMD || !endYMD) return 1;
  const s = new Date(`${startYMD}T00:00:00`);
  const e = new Date(`${endYMD}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return 1;
  const diff = Math.round((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
  return diff >= 0 ? diff + 1 : 1;
}

/**
 * Parser teks massal panitia (mendukung tempelan WhatsApp, Excel/Sheets, dan daftar baris biasa).
 */
function parseBulkPanitia(rawText) {
  return (rawText || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const cleaned = line.replace(/^(\d+[.)]\s*|[-*•]\s*)/, '').trim();
      if (!cleaned) return null;

      // Pisahkan lewat Tab (Excel), ":", ",", atau " - " (spasi di sekitar tanda hubung)
      const match = cleaned.match(/^([^\t:,]+?)\s*(?:\t|:|,|\s+[-–]\s*)\s*(.+)$/);
      if (match) {
        return {
          role: match[1].trim() || 'Anggota Panitia',
          name: match[2].trim(),
          nim: '',
          division: '',
          contact: '',
        };
      }
      return {
        role: 'Anggota Panitia',
        name: cleaned,
        nim: '',
        division: '',
        contact: '',
      };
    })
    .filter((item) => item && item.name.length > 0);
}

export default function AddProkerModal({ isOpen, onClose, initialDate = '' }) {
  const { ormawas, prokers, addProker, currentUser } = useStore(
    useShallow((state) => ({
      ormawas: state.ormawas,
      prokers: state.prokers,
      addProker: state.addProker,
      currentUser: state.currentUser,
    }))
  );

  // Field inti
  const defaultOrmawaId =
    currentUser?.ormawaId && currentUser.ormawaId !== 'dpm' ? currentUser.ormawaId : 'bem';
  const [ormawaId, setOrmawaId] = useState(defaultOrmawaId);
  const [title, setTitle] = useState('');
  const [pic, setPic] = useState('');

  // Jadwal terpadu: 'single' (1 Hari) | 'range' (Rentang) | 'custom' (Pilih Manual)
  const [scheduleMode, setScheduleMode] = useState('single');
  const [startDate, setStartDate] = useState(initialDate || '');
  const [endDate, setEndDate] = useState('');
  const [selectedDates, setSelectedDates] = useState(initialDate ? [initialDate] : []);

  const [targetPeserta, setTargetPeserta] = useState('');

  // Progressive disclosure detail tambahan
  const [showOptionalDetails, setShowOptionalDetails] = useState(false);
  const [divisi, setDivisi] = useState('');
  const [picContact, setPicContact] = useState('');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [tujuanText, setTujuanText] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [isScanningDoc, setIsScanningDoc] = useState(false);
  const [detectedDoc, setDetectedDoc] = useState(null);
  const [includeDetectedPanitia, setIncludeDetectedPanitia] = useState(true);

  // Anggota Panitia (mendukung Input Satuan & Input Massal)
  const [showPanitiaDetails, setShowPanitiaDetails] = useState(false);
  const [panitiaMode, setPanitiaMode] = useState('bulk'); // 'bulk' | 'single'
  const [panitiaList, setPanitiaList] = useState([]);
  const [bulkPanitiaText, setBulkPanitiaText] = useState('');
  const [bulkFeedback, setBulkFeedback] = useState('');
  const locationTextareaRef = useRef(null);

  useEffect(() => {
    const el = locationTextareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(40, el.scrollHeight)}px`;
  }, [location, isOpen]);
  const [singleRole, setSingleRole] = useState('');
  const [singleName, setSingleName] = useState('');

  const [errorMessage, setErrorMessage] = useState('');
  const submitRateLimit = useRateLimit('form:proker', RATE_LIMIT_POLICIES.FORM_MUTATION);

  useEffect(() => {
    if (isOpen) {
      setOrmawaId(
        currentUser?.ormawaId && currentUser.ormawaId !== 'dpm' ? currentUser.ormawaId : 'bem'
      );
      setTitle('');
      setPic('');
      setScheduleMode('single');
      setStartDate(initialDate || '');
      setEndDate('');
      setSelectedDates(initialDate ? [initialDate] : []);
      setTargetPeserta('');
      setDivisi('');
      setPicContact('');
      setLocation('');
      setDescription('');
      setTujuanText('');
      setSelectedFile(null);
      setFileError('');
      setIsScanningDoc(false);
      setDetectedDoc(null);
      setIncludeDetectedPanitia(true);
      setPanitiaList([]);
      setBulkPanitiaText('');
      setBulkFeedback('');
      setSingleRole('');
      setSingleName('');
      setPanitiaMode('bulk');
      setShowPanitiaDetails(false);
      setShowOptionalDetails(false);
      setErrorMessage('');
    }
  }, [isOpen, initialDate, currentUser?.ormawaId]);

  const parsedBulkPreview = useMemo(() => parseBulkPanitia(bulkPanitiaText), [bulkPanitiaText]);

  if (!isOpen) return null;

  const prokerDates = prokers.flatMap((p) =>
    Array.isArray(p.eventDates) && p.eventDates.length > 0
      ? p.eventDates
      : [p.startDate, p.endDate].filter(Boolean)
  );
  const effectiveStartDate =
    scheduleMode === 'custom' ? selectedDates[0] || '' : startDate;
  const effectiveEndDate =
    scheduleMode === 'custom'
      ? selectedDates[selectedDates.length - 1] || ''
      : scheduleMode === 'range'
      ? endDate || startDate
      : startDate;
  const durationDays =
    scheduleMode === 'custom'
      ? selectedDates.length
      : scheduleMode === 'range' && startDate
      ? diffDaysInclusive(startDate, effectiveEndDate)
      : 1;

  const overlappingProkers =
    scheduleMode === 'custom'
      ? selectedDates.length > 0
        ? prokers.filter((p) =>
            selectedDates.some((d) =>
              Array.isArray(p.eventDates) && p.eventDates.length > 0
                ? p.eventDates.includes(d)
                : p.startDate <= d && p.endDate >= d
            )
          )
        : []
      : startDate
      ? prokers.filter(
          (p) =>
            (p.startDate <= effectiveEndDate && p.endDate >= startDate) ||
            p.startDate === startDate
        )
      : [];

  const today = new Date();
  const startObj = effectiveStartDate ? new Date(`${effectiveStartDate}T00:00:00`) : null;
  const daysDiff = startObj
    ? Math.ceil((startObj.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    : null;
  const isDadakanWarning = daysDiff !== null && daysDiff < 14 && selectedFile;

  const handleStartDateChange = (val) => {
    setStartDate(val);
    if (scheduleMode === 'range' && (!endDate || (val && endDate < val))) {
      setEndDate(val);
    }
    if (errorMessage) setErrorMessage('');
  };

  const handleEndDateChange = (val) => {
    if (startDate && val && val < startDate) {
      setEndDate(startDate);
    } else {
      setEndDate(val);
    }
  };

  const handleCustomDatesChange = (dates) => {
    setSelectedDates(dates);
    if (dates.length > 0) {
      setStartDate(dates[0]);
      setEndDate(dates[dates.length - 1]);
    }
    if (errorMessage) setErrorMessage('');
  };

  const handleRemoveCustomDate = (dateToRemove) => {
    handleCustomDatesChange(selectedDates.filter((d) => d !== dateToRemove));
  };

  const handleSwitchScheduleMode = (nextMode) => {
    setScheduleMode(nextMode);
    if (nextMode === 'range' && startDate && (!endDate || endDate < startDate)) {
      setEndDate(addDaysYMD(startDate, 1));
    }
    if (nextMode === 'single') {
      setEndDate('');
    }
    if (nextMode === 'custom') {
      if (selectedDates.length === 0 && startDate) {
        setSelectedDates([startDate]);
      }
    }
    if (errorMessage) setErrorMessage('');
  };

  const handleQuickStartDate = (daysAhead) => {
    const picked = addDaysYMD('', daysAhead);
    handleStartDateChange(picked);
  };

  const handleQuickDuration = (totalDays) => {
    if (!startDate) return;
    setScheduleMode('range');
    setEndDate(addDaysYMD(startDate, Math.max(0, totalDays - 1)));
  };

  const handleFileChange = async (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 8 * 1024 * 1024) {
        const mb = (file.size / (1024 * 1024)).toFixed(1);
        setFileError(
          `Ukuran proposal (${mb} MB) melebihi batas maksimal 8 MB. Kompres dokumen PDF terlebih dahulu.`
        );
        setSelectedFile(null);
        setDetectedDoc(null);
        return;
      }
      setFileError('');
      setSelectedFile({
        name: file.name,
        size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
      });
      setDetectedDoc(null);
      setIsScanningDoc(true);
      try {
        const parsed = await parseProposalOrLpjFile(file);
        setDetectedDoc(parsed);

        const meta = parsed?.metadata;
        if (meta) {
          if (meta.title && !title.trim()) setTitle(meta.title);
          if (meta.location && !location.trim()) setLocation(meta.location);
          if (meta.pic && !pic.trim()) setPic(meta.pic);
          if (!targetPeserta.trim()) {
            if (meta.targetAudience) {
              setTargetPeserta(meta.targetAudience);
            } else if (meta.targetPeserta) {
              setTargetPeserta(String(meta.targetPeserta));
            }
          }
          if (meta.eventDates?.length > 0 && !startDate) {
            setScheduleMode(meta.scheduleMode || 'single');
            setStartDate(meta.startDate);
            setEndDate(meta.scheduleMode === 'range' ? meta.endDate : '');
            setSelectedDates(meta.eventDates);
          }
          if (meta.description && !description.trim()) {
            setDescription(meta.description);
            setShowOptionalDetails(true);
          }
          if (meta.tujuan?.length > 0 && !tujuanText.trim()) {
            setTujuanText(meta.tujuan.join('\n'));
            setShowOptionalDetails(true);
          }
        }

        if (parsed?.kepanitiaan?.length > 0) {
          setPanitiaList((prev) => {
            const existingKeys = new Set(
              prev.map(
                (item) =>
                  `${(item.role || '').toLowerCase()}|${(item.name || '').toLowerCase()}`
              )
            );
            const newRows = parsed.kepanitiaan.filter((item) => {
              const key = `${(item.role || '').toLowerCase()}|${(item.name || '').toLowerCase()}`;
              if (existingKeys.has(key)) return false;
              existingKeys.add(key);
              return true;
            });
            return newRows.length > 0 ? [...prev, ...newRows] : prev;
          });
          setShowPanitiaDetails(true);
          setBulkFeedback(
            `${parsed.kepanitiaan.length} anggota kepanitiaan otomatis terdeteksi dari dokumen. Anda tetap dapat mengedit, menghapus, atau menambahkan secara manual.`
          );
        }
      } catch (err) {
        setDetectedDoc({
          docType: 'unknown',
          isScanned: false,
          unsupportedFormat: true,
          rundown: [],
          pemasukan: [],
          pengeluaran: [],
          kepanitiaan: [],
          validation: { status: 'none', checks: [] },
          warnings: [err?.message || 'Gagal membaca isi dokumen secara otomatis.'],
        });
      } finally {
        setIsScanningDoc(false);
      }
    }
  };

  const handleImportBulkPanitia = () => {
    if (parsedBulkPreview.length === 0) return;
    setPanitiaList((prev) => {
      const existingKeys = new Set(
        prev.map((item) => `${(item.role || '').toLowerCase()}|${(item.name || '').toLowerCase()}`)
      );
      const uniqueNew = parsedBulkPreview.filter((item) => {
        const key = `${item.role.toLowerCase()}|${item.name.toLowerCase()}`;
        if (existingKeys.has(key)) return false;
        existingKeys.add(key);
        return true;
      });
      setBulkFeedback(
        uniqueNew.length > 0
          ? `${uniqueNew.length} anggota ditambahkan ke daftar.`
          : 'Semua nama di daftar sudah ada.'
      );
      return [...prev, ...uniqueNew];
    });
    setBulkPanitiaText('');
  };

  const handleAddSinglePanitia = () => {
    const cleanName = singleName.trim();
    if (!cleanName) return;
    setPanitiaList((prev) => [
      ...prev,
      {
        role: singleRole.trim() || 'Anggota Panitia',
        name: cleanName,
        nim: '',
        division: '',
        contact: '',
      },
    ]);
    setSingleName('');
    setBulkFeedback('');
  };

  const handleRemovePanitiaRow = (index) => {
    setPanitiaList((prev) => prev.filter((_, i) => i !== index));
  };

  const handlePanitiaChange = (index, field, value) => {
    setPanitiaList((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMessage('');

    const rateStatus = submitRateLimit.check();
    if (!rateStatus.allowed) {
      setErrorMessage(rateStatus.message);
      return;
    }

    if (fileError) {
      setErrorMessage(
        'Berkas proposal melebihi batas 8 MB. Ganti dengan berkas yang sudah dikompresi.'
      );
      return;
    }

    if (!title.trim()) {
      setErrorMessage('Mohon isi Nama Program Kerja.');
      return;
    }
    if (!pic.trim()) {
      setErrorMessage('Mohon isi Nama Ketua Pelaksana (PIC).');
      return;
    }
    if (scheduleMode === 'custom' ? selectedDates.length === 0 : !startDate) {
      setErrorMessage(
        scheduleMode === 'custom'
          ? 'Mohon pilih minimal 1 tanggal pelaksanaan.'
          : 'Mohon pilih Tanggal Mulai kegiatan.'
      );
      return;
    }
    if (!selectedFile) {
      setErrorMessage('Mohon unggah Proposal Kegiatan (PDF atau DOCX, maks. 8 MB).');
      return;
    }

    // Ikut sertakan teks massal yang belum sempat diklik "Tambahkan" agar tidak hilang
    const unimportedBulk = parseBulkPanitia(bulkPanitiaText);
    const mergedPanitia = [...panitiaList];
    const existingKeys = new Set(
      mergedPanitia.map(
        (item) => `${(item.role || '').toLowerCase()}|${(item.name || '').toLowerCase()}`
      )
    );
    unimportedBulk.forEach((item) => {
      const key = `${item.role.toLowerCase()}|${item.name.toLowerCase()}`;
      if (!existingKeys.has(key)) {
        existingKeys.add(key);
        mergedPanitia.push(item);
      }
    });

    const tujuanArray = tujuanText
      .split('\n')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);

    const customPanitia = [
      {
        role: 'Ketua Pelaksana',
        name: pic.trim(),
        contact: picContact.trim() || '-',
        division: divisi.trim() || 'BPH',
      },
    ];

    mergedPanitia.forEach((p) => {
      if (p.name.trim() || p.role.trim()) {
        customPanitia.push({
          role: p.role.trim() || 'Anggota Panitia',
          name: p.name.trim() || 'Panitia Pelaksana',
          nim: p.nim?.trim() || '',
          contact: p.contact.trim() || '-',
          division: p.division.trim() || 'Panitia Pelaksana',
        });
      }
    });

    // Hindari duplikat bila Ketua Pelaksana sudah ada di hasil deteksi otomatis
    const dedupedPanitia = [];
    const seenPanitiaKeys = new Set();
    customPanitia.forEach((p) => {
      const key = `${(p.role || '').toLowerCase()}|${(p.name || '').toLowerCase()}`;
      if (!seenPanitiaKeys.has(key)) {
        seenPanitiaKeys.add(key);
        dedupedPanitia.push(p);
      }
    });

    const detectedRundown = detectedDoc?.rundown?.length > 0 ? detectedDoc.rundown : null;
    const detectedRabBreakdown =
      detectedDoc?.pengeluaran?.length > 0
        ? detectedDoc.pengeluaran.map((item) => ({
            pos: item.pos,
            desc: item.desc || '',
            date: item.date || '',
            category: item.category || '',
            subtotal: Number(item.subtotal) || 0,
          }))
        : null;
    const detectedTotalRab = detectedRabBreakdown
      ? detectedRabBreakdown.reduce((acc, item) => acc + (Number(item.subtotal) || 0), 0)
      : Number(detectedDoc?.totalAnggaran) || 0;

    const rawTarget = String(targetPeserta || '').trim();
    const isPureNumberTarget = /^\d+$/.test(rawTarget);
    const extractedTargetNum = isPureNumberTarget
      ? Number(rawTarget)
      : Number(rawTarget.match(/\b(\d+)\b/)?.[1]) || Number(detectedDoc?.metadata?.targetPeserta) || 0;
    const targetAudienceText = isPureNumberTarget ? '' : rawTarget;

    addProker({
      ormawaId,
      title: title.trim(),
      divisi: divisi.trim(),
      pic: pic.trim(),
      picContact: picContact.trim(),
      startDate: effectiveStartDate,
      endDate: effectiveEndDate || effectiveStartDate,
      eventDates: scheduleMode === 'custom' ? selectedDates : null,
      location: location.trim(),
      targetPeserta: extractedTargetNum,
      targetAudience: targetAudienceText,
      rab: detectedTotalRab,
      description: description.trim(),
      tujuan: tujuanArray.length > 0 ? tujuanArray : null,
      kepanitiaan: dedupedPanitia,
      rundown: detectedRundown,
      rabBreakdown: detectedRabBreakdown,
      proposal: selectedFile
        ? {
            fileName: selectedFile.name,
            fileSize: selectedFile.size,
          }
        : null,
    });

    submitRateLimit.recordAttempt();
    onClose();
  };

  const currentOrmawaObj = ormawas.find((o) => o.id === ormawaId);
  const totalAttachedPanitia = panitiaList.length + parsedBulkPreview.length;
  const filledOptionalCount = [
    divisi.trim(),
    picContact.trim(),
    description.trim(),
    tujuanText.trim(),
  ].filter(Boolean).length;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[95vw] sm:max-w-xl p-0 overflow-hidden rounded-2xl border border-slate-200/90 shadow-2xl max-h-[92dvh] flex flex-col">
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          {/* Header Ringkas */}
          <DialogHeader className="px-5 sm:px-6 py-4 border-b border-slate-100 bg-white shrink-0">
            <DialogTitle className="text-base font-extrabold text-slate-900 tracking-tight">
              Tambah Program Kerja
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 mt-0.5">
              Isi data inti saja untuk langsung menyimpan. Panitia &amp; detail lain bisa dilengkapi cepat.
            </DialogDescription>
          </DialogHeader>

          {/* Body 1 Layar */}
          <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4 text-xs">
            {errorMessage && (
              <div
                role="alert"
                className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-800"
              >
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span className="text-xs font-medium flex-1">{errorMessage}</span>
              </div>
            )}

            {/* 1. Ormawa Penyelenggara */}
            {currentUser?.ormawaId === 'dpm' ? (
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1.5">Ormawa</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ormawas.map((o) => {
                    const isSelected = ormawaId === o.id;
                    return (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => setOrmawaId(o.id)}
                        className={`min-h-[42px] px-2.5 rounded-xl border flex items-center justify-center gap-2 transition cursor-pointer ${
                          isSelected
                            ? 'border-red-600 bg-red-50/70 text-red-900 font-bold'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <img src={o.logo} alt="" className="w-4 h-4 object-contain shrink-0" />
                        <span className="text-xs truncate">{o.shortName}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="py-2.5 px-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <img src={currentOrmawaObj?.logo} alt="" className="w-5 h-5 object-contain" />
                  <span className="text-xs font-bold text-slate-800">
                    {currentOrmawaObj?.name}
                  </span>
                </div>
                <span className="text-[10px] text-slate-400 font-medium">Penyelenggara</span>
              </div>
            )}

            {/* 2. Nama Program Kerja & Ketua Pelaksana */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-7">
                <label
                  htmlFor="proker-title-input"
                  className="text-[11px] font-bold text-slate-700 block mb-1.5"
                >
                  Nama Program Kerja <span className="text-red-500">*</span>
                </label>
                <input
                  id="proker-title-input"
                  type="text"
                  autoFocus
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (errorMessage) setErrorMessage('');
                  }}
                  placeholder="Contoh: Seminar Nasional AI 2026"
                  className="w-full h-10 bg-white border border-slate-200 rounded-xl px-3.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/15 focus:border-red-500 transition"
                />
              </div>

              <div className="sm:col-span-5">
                <label
                  htmlFor="proker-pic-input"
                  className="text-[11px] font-bold text-slate-700 block mb-1.5"
                >
                  Ketua Pelaksana <span className="text-red-500">*</span>
                </label>
                <input
                  id="proker-pic-input"
                  type="text"
                  value={pic}
                  onChange={(e) => {
                    setPic(e.target.value);
                    if (errorMessage) setErrorMessage('');
                  }}
                  placeholder="Nama penanggung jawab"
                  className="w-full h-10 bg-white border border-slate-200 rounded-xl px-3.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/15 focus:border-red-500 transition"
                />
              </div>
            </div>

            {/* 3. Jadwal Pelaksanaan Terpadu (1 Hari / Rentang / Pilih Manual) */}
            <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-[11px] font-bold text-slate-700 inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-red-600" />
                  <span>
                    Jadwal Pelaksanaan <span className="text-red-500">*</span>
                  </span>
                  {durationDays > 1 || (scheduleMode === 'custom' && selectedDates.length > 0) ? (
                    <span className="text-[10px] font-bold bg-white text-slate-700 border border-slate-200 px-1.5 py-0.5 rounded-md tabular-nums">
                      {durationDays} hari
                    </span>
                  ) : null}
                </span>

                <div className="inline-flex p-0.5 bg-slate-200/70 rounded-lg text-[11px] font-bold">
                  {[
                    { id: 'single', label: '1 Hari' },
                    { id: 'range', label: 'Rentang' },
                    { id: 'custom', label: 'Pilih Manual' },
                  ].map((modeOpt) => (
                    <button
                      key={modeOpt.id}
                      type="button"
                      onClick={() => handleSwitchScheduleMode(modeOpt.id)}
                      className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                        scheduleMode === modeOpt.id
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {modeOpt.label}
                    </button>
                  ))}
                </div>
              </div>

              {scheduleMode === 'single' ? (
                <DatePickerDropdown
                  value={startDate}
                  onChange={handleStartDateChange}
                  placeholder="Pilih tanggal pelaksanaan"
                  highlightDates={prokerDates}
                />
              ) : scheduleMode === 'range' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <span className="text-[10px] font-semibold text-slate-500 block mb-1">
                      Mulai
                    </span>
                    <DatePickerDropdown
                      value={startDate}
                      onChange={handleStartDateChange}
                      placeholder="Tanggal mulai"
                      highlightDates={prokerDates}
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold text-slate-500 block mb-1">
                      Selesai
                    </span>
                    <DatePickerDropdown
                      value={effectiveEndDate}
                      onChange={handleEndDateChange}
                      placeholder="Tanggal selesai"
                      highlightDates={prokerDates}
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <DatePickerDropdown
                    multiple
                    selectedDates={selectedDates}
                    onChangeMultiple={handleCustomDatesChange}
                    placeholder="Klik beberapa tanggal di kalender (mis. 9, 10, 14)"
                    highlightDates={prokerDates}
                  />
                  {selectedDates.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedDates.map((d) => {
                        const parts = d.split('-');
                        const label =
                          parts.length === 3
                            ? `${Number(parts[2])}/${Number(parts[1])}/${parts[0]}`
                            : d;
                        return (
                          <span
                            key={d}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-red-200 text-red-700 text-[10.5px] font-bold tabular-nums"
                          >
                            <span>{label}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveCustomDate(d)}
                              className="text-red-400 hover:text-red-700 cursor-pointer"
                              aria-label={`Hapus tanggal ${label}`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Quick Date / Duration Presets */}
              {scheduleMode !== 'custom' && (
                <div className="flex items-center justify-between gap-2 flex-wrap pt-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-medium text-slate-400">Cepat:</span>
                    {[
                      { label: 'Besok', days: 1 },
                      { label: '+7 hr', days: 7 },
                      { label: '+14 hr', days: 14 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => handleQuickStartDate(preset.days)}
                        className="px-2 py-0.5 rounded-md bg-white hover:bg-red-50 hover:text-red-700 hover:border-red-200 border border-slate-200 text-[10px] font-semibold text-slate-600 transition cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>

                  {scheduleMode === 'range' && startDate && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-medium text-slate-400">Durasi:</span>
                      {[2, 3, 5].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => handleQuickDuration(d)}
                          className={`px-2 py-0.5 rounded-md border text-[10px] font-semibold transition cursor-pointer tabular-nums ${
                            durationDays === d
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {d} hr
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {overlappingProkers.length > 0 && (
                <div className="p-2 bg-amber-50 border border-amber-200/80 rounded-lg flex items-center gap-2 text-amber-800 text-[11px]">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span className="truncate">
                    <strong>Bentrok:</strong> {overlappingProkers.map((p) => p.title).join(', ')}
                  </span>
                </div>
              )}
            </div>

            {/* 4. Target Peserta & Lokasi (full-width agar alamat panjang dari Proposal/LPJ tidak terpotong) */}
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="proker-target-input"
                  className="text-[11px] font-bold text-slate-700 block mb-1.5"
                >
                  Target Peserta
                </label>
                <input
                  id="proker-target-input"
                  type="text"
                  value={targetPeserta}
                  onChange={(e) => setTargetPeserta(e.target.value)}
                  placeholder="100 atau 4 lembaga (BEM, DPM, HMJ)"
                  className="w-full h-10 bg-white border border-slate-200 rounded-xl px-3.5 text-xs font-semibold text-slate-900 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-red-500/15 focus:border-red-500 transition"
                />
              </div>

              <div>
                <label
                  htmlFor="proker-location-input"
                  className="text-[11px] font-bold text-slate-700 block mb-1.5"
                >
                  Lokasi
                </label>
                <textarea
                  ref={locationTextareaRef}
                  id="proker-location-input"
                  rows={1}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder={
                    isScanningDoc
                      ? 'Mendeteksi lokasi dari dokumen...'
                      : 'Terisi otomatis dari proposal/LPJ, atau ketik manual'
                  }
                  className="w-full min-h-[40px] bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/15 focus:border-red-500 transition resize-none overflow-hidden"
                />
              </div>
            </div>

            {/* 5. Upload Proposal Kegiatan (Wajib) */}
            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1.5">
                Proposal Kegiatan <span className="text-red-500">*</span>
              </label>
              <div
                className={`border border-dashed rounded-xl p-3.5 text-center transition relative cursor-pointer ${
                  selectedFile
                    ? 'border-emerald-300 bg-emerald-50/50 hover:bg-emerald-50'
                    : fileError
                      ? 'border-rose-300 bg-rose-50/40'
                      : 'border-slate-300 bg-slate-50/60 hover:bg-slate-50 hover:border-red-300'
                }`}
              >
                <input
                  type="file"
                  accept=".pdf,.docx,.doc"
                  onChange={handleFileChange}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  aria-label="Unggah proposal kegiatan"
                />
                {selectedFile ? (
                  <div className="flex items-center justify-center gap-2 text-emerald-700 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="truncate max-w-[280px] text-xs">
                      {selectedFile.name} ({selectedFile.size})
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 underline ml-1">
                      Ganti
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-2 text-slate-600">
                    <UploadCloud className="w-4 h-4 text-red-500 shrink-0" />
                    <span className="text-xs font-medium">
                      Pilih atau seret file PDF / DOCX (<strong className="text-slate-800">maks. 8 MB</strong>)
                    </span>
                  </div>
                )}
              </div>

              {fileError && (
                <div className="mt-2 p-2.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2 text-rose-800 text-[11px]">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{fileError}</span>
                </div>
              )}

              {isDadakanWarning && (
                <div className="mt-2 p-2 bg-amber-50 border border-amber-200/80 rounded-xl flex items-center gap-2 text-amber-800 text-[11px]">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>
                    Kurang dari 14 hari ({daysDiff} hari lagi), akan ditandai pengajuan mendesak.
                  </span>
                </div>
              )}

              {isScanningDoc && (
                <div className="mt-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 text-xs font-medium flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-slate-500 shrink-0" />
                  <span>Mendeteksi Rundown &amp; RAB dari dokumen...</span>
                </div>
              )}

              {!isScanningDoc && detectedDoc && (
                <DetectedDocumentPreview
                  detected={detectedDoc}
                  onUpdateRundown={(nextRundown) =>
                    setDetectedDoc((prev) => (prev ? { ...prev, rundown: nextRundown } : prev))
                  }
                  onUpdatePengeluaran={(nextPengeluaran) =>
                    setDetectedDoc((prev) =>
                      prev ? { ...prev, pengeluaran: nextPengeluaran } : prev
                    )
                  }
                  onUpdatePanitia={(nextPanitia) => {
                    setDetectedDoc((prev) =>
                      prev ? { ...prev, kepanitiaan: nextPanitia } : prev
                    );
                    setPanitiaList(nextPanitia);
                  }}
                  includePanitia={includeDetectedPanitia}
                  onToggleIncludePanitia={(checked) => {
                    setIncludeDetectedPanitia(checked);
                    if (!checked) {
                      const detectedKeys = new Set(
                        (detectedDoc?.kepanitiaan || []).map(
                          (p) => `${(p.role || '').toLowerCase()}|${(p.name || '').toLowerCase()}`
                        )
                      );
                      setPanitiaList((prev) =>
                        prev.filter(
                          (p) =>
                            !detectedKeys.has(
                              `${(p.role || '').toLowerCase()}|${(p.name || '').toLowerCase()}`
                            )
                        )
                      );
                    } else if (detectedDoc?.kepanitiaan?.length > 0) {
                      setPanitiaList((prev) => {
                        const existing = new Set(
                          prev.map(
                            (p) => `${(p.role || '').toLowerCase()}|${(p.name || '').toLowerCase()}`
                          )
                        );
                        const addBack = detectedDoc.kepanitiaan.filter(
                          (p) =>
                            !existing.has(
                              `${(p.role || '').toLowerCase()}|${(p.name || '').toLowerCase()}`
                            )
                        );
                        return [...prev, ...addBack];
                      });
                    }
                  }}
                />
              )}
            </div>

            {/* 5. Anggota Panitia (Input Massal Tempel WA/Excel + Input Satuan Cepat) */}
            <div className="border border-slate-200/90 rounded-2xl overflow-hidden bg-slate-50/50">
              <button
                type="button"
                onClick={() => setShowPanitiaDetails((prev) => !prev)}
                className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-slate-100/70 transition cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-red-600" />
                  <span className="text-xs font-bold text-slate-800">Anggota Panitia</span>
                  <span className="text-[11px] text-slate-400 font-medium">(opsional)</span>
                  {totalAttachedPanitia > 0 && (
                    <span className="text-[10px] font-bold bg-red-50 text-red-700 border border-red-200/70 px-1.5 py-0.5 rounded-md tabular-nums">
                      {totalAttachedPanitia} orang
                    </span>
                  )}
                </span>
                {showPanitiaDetails ? (
                  <ChevronUp className="w-4 h-4 text-slate-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-500" />
                )}
              </button>

              {showPanitiaDetails && (
                <div className="p-4 border-t border-slate-200/80 bg-white space-y-3">
                  {/* Switch Mode Input Panitia */}
                  <div className="inline-flex p-0.5 bg-slate-100 rounded-lg border border-slate-200/70 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setPanitiaMode('bulk')}
                      className={`px-3 py-1 rounded-md transition cursor-pointer inline-flex items-center gap-1.5 ${
                        panitiaMode === 'bulk'
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <ListPlus className="w-3.5 h-3.5" />
                      <span>Tempel Massal</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPanitiaMode('single')}
                      className={`px-3 py-1 rounded-md transition cursor-pointer inline-flex items-center gap-1.5 ${
                        panitiaMode === 'single'
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Satu per Satu</span>
                    </button>
                  </div>

                  {panitiaMode === 'bulk' ? (
                    <div className="space-y-2">
                      <textarea
                        rows={4}
                        value={bulkPanitiaText}
                        onChange={(e) => {
                          setBulkPanitiaText(e.target.value);
                          if (bulkFeedback) setBulkFeedback('');
                        }}
                        placeholder={
                          'Tempel daftar dari WhatsApp atau Excel (1 orang per baris):\nSekretaris - Budi Santoso\nBendahara: Siti Aminah\nHumas, Andi Pratama\nRina Sari'
                        }
                        className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/15 focus:border-red-500 transition resize-y"
                      />
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <span className="text-[11px] text-slate-500">
                          {parsedBulkPreview.length > 0 ? (
                            <>
                              Terdeteksi{' '}
                              <strong className="text-slate-900 tabular-nums">
                                {parsedBulkPreview.length} anggota
                              </strong>{' '}
                              siap ditambahkan.
                            </>
                          ) : bulkFeedback ? (
                            <span className="text-emerald-700 font-semibold">{bulkFeedback}</span>
                          ) : (
                            'Format bebas: Jabatan - Nama, Jabatan: Nama, atau cukup Nama.'
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={handleImportBulkPanitia}
                          disabled={parsedBulkPreview.length === 0}
                          className="min-h-[34px] px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-[11px] font-bold transition cursor-pointer disabled:cursor-not-allowed inline-flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>
                            Tambahkan {parsedBulkPreview.length > 0 ? parsedBulkPreview.length : ''}
                          </span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <datalist id="panitia-role-list">
                        {ROLE_SUGGESTIONS.map((r) => (
                          <option key={r} value={r} />
                        ))}
                      </datalist>
                      <div className="grid grid-cols-12 gap-2">
                        <input
                          type="text"
                          list="panitia-role-list"
                          value={singleRole}
                          onChange={(e) => setSingleRole(e.target.value)}
                          placeholder="Jabatan (mis. Humas)"
                          className="col-span-5 h-9 bg-slate-50/70 border border-slate-200 rounded-xl px-3 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/15 focus:border-red-500"
                        />
                        <input
                          type="text"
                          value={singleName}
                          onChange={(e) => setSingleName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddSinglePanitia();
                            }
                          }}
                          placeholder="Nama lengkap (Enter)"
                          className="col-span-5 h-9 bg-slate-50/70 border border-slate-200 rounded-xl px-3 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/15 focus:border-red-500"
                        />
                        <button
                          type="button"
                          onClick={handleAddSinglePanitia}
                          disabled={!singleName.trim()}
                          className="col-span-2 h-9 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold transition cursor-pointer disabled:cursor-not-allowed flex items-center justify-center"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Daftar Panitia Tersimpan */}
                  {panitiaList.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-slate-700 tabular-nums">
                          Daftar Panitia ({panitiaList.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => setPanitiaList([])}
                          className="text-rose-600 hover:text-rose-700 font-semibold cursor-pointer"
                        >
                          Hapus semua
                        </button>
                      </div>

                      <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
                        {panitiaList.map((p, idx) => (
                          <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                            <input
                              type="text"
                              value={p.role}
                              onChange={(e) => handlePanitiaChange(idx, 'role', e.target.value)}
                              placeholder="Jabatan"
                              className="col-span-5 h-8 bg-slate-50 border border-slate-200 rounded-lg px-2.5 text-[11px] text-slate-800 focus:bg-white focus:outline-none focus:border-red-500"
                            />
                            <input
                              type="text"
                              value={p.name}
                              onChange={(e) => handlePanitiaChange(idx, 'name', e.target.value)}
                              placeholder="Nama lengkap"
                              className="col-span-6 h-8 bg-slate-50 border border-slate-200 rounded-lg px-2.5 text-[11px] text-slate-800 focus:bg-white focus:outline-none focus:border-red-500"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemovePanitiaRow(idx)}
                              className="col-span-1 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                              aria-label={`Hapus panitia ${idx + 1}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* 6. Detail Tambahan (Opsional) */}
            <div className="border border-slate-200/90 rounded-2xl overflow-hidden bg-slate-50/50">
              <button
                type="button"
                onClick={() => setShowOptionalDetails((prev) => !prev)}
                className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-slate-100/70 transition cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-800">Detail tambahan</span>
                  <span className="text-[11px] text-slate-400 font-medium">(opsional)</span>
                  {filledOptionalCount > 0 && (
                    <span className="text-[10px] font-bold bg-red-50 text-red-700 border border-red-200/70 px-1.5 py-0.5 rounded-md tabular-nums">
                      {filledOptionalCount} terisi
                    </span>
                  )}
                </span>
                {showOptionalDetails ? (
                  <ChevronUp className="w-4 h-4 text-slate-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-500" />
                )}
              </button>

              {showOptionalDetails && (
                <div className="p-4 border-t border-slate-200/80 bg-white space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                        Divisi
                      </label>
                      <input
                        type="text"
                        value={divisi}
                        onChange={(e) => setDivisi(e.target.value)}
                        placeholder="Humas / Litbang"
                        className="w-full h-9 bg-slate-50/70 border border-slate-200 rounded-xl px-3 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/15 focus:border-red-500 transition"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                        No. WhatsApp PIC
                      </label>
                      <input
                        type="text"
                        value={picContact}
                        onChange={(e) => setPicContact(e.target.value)}
                        placeholder="0812-xxxx-xxxx"
                        className="w-full h-9 bg-slate-50/70 border border-slate-200 rounded-xl px-3 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/15 focus:border-red-500 transition"
                      />
                    </div>
                  </div>

                  {/* Deskripsi Singkat */}
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                      Deskripsi Singkat
                    </label>
                    <textarea
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Gambaran singkat konsep kegiatan..."
                      className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/15 focus:border-red-500 transition resize-none"
                    />
                  </div>

                  {/* Tujuan & Output */}
                  <div>
                    <label className="text-[11px] font-semibold text-slate-600 block mb-1">
                      Tujuan &amp; Output (1 baris per poin)
                    </label>
                    <textarea
                      rows={2}
                      value={tujuanText}
                      onChange={(e) => setTujuanText(e.target.value)}
                      placeholder={'Partisipasi 100+ peserta\nDokumentasi & laporan hasil'}
                      className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/15 focus:border-red-500 transition resize-none"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Sticky Footer */}
          <div className="px-5 sm:px-6 py-3.5 border-t border-slate-100 bg-white shrink-0 flex items-center justify-end gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-xl font-semibold h-10 px-4 border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer text-xs"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={submitRateLimit.isBlocked}
              className="rounded-xl font-bold h-10 px-5 bg-red-600 hover:bg-red-700 disabled:bg-slate-300 disabled:text-slate-600 text-white shadow-none cursor-pointer disabled:cursor-not-allowed flex items-center gap-1.5 text-xs active:scale-[0.98] transition"
            >
              <CheckCircle2 className="w-4 h-4 text-current" />
              <span>
                {submitRateLimit.isBlocked
                  ? `Tunggu ${submitRateLimit.cooldownLabel}`
                  : 'Simpan Program Kerja'}
              </span>
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
