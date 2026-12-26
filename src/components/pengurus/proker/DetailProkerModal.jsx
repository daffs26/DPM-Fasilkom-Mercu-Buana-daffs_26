import React, { useState, useEffect, useRef } from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter 
} from '@/components/ui/dialog';
import { 
  Calendar, 
  MapPin, 
  Users, 
  Clock, 
  FileText, 
  User, 
  Wallet,
  FileCheck,
  Camera,
  Receipt
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { useShallow } from 'zustand/react/shallow';
import { formatRupiah, getStatusBadge, formatDateIndo, formatDateRange } from '@/utils/formatters';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function formatShortDateRange(startDate, endDate) {
  const parse = (s) => {
    if (!s || typeof s !== 'string') return null;
    const [y, m, d] = s.split('-').map(Number);
    return y && m && d ? { y, m, d, label: SHORT_MONTHS[m - 1] || '' } : null;
  };
  const s = parse(startDate);
  const e = parse(endDate || startDate);
  if (!s) return formatDateRange(startDate, endDate);
  if (!e || (s.y === e.y && s.m === e.m && s.d === e.d)) return `${s.d} ${s.label} ${s.y}`;
  if (s.y === e.y && s.m === e.m) return `${s.d} - ${e.d} ${s.label} ${s.y}`;
  if (s.y === e.y) return `${s.d} ${s.label} - ${e.d} ${e.label} ${s.y}`;
  return `${s.d} ${s.label} ${s.y} - ${e.d} ${e.label} ${e.y}`;
}

// Tab Sub-Components
import DetailOverviewTab from './detail-tabs/TabRingkasan';
import DetailPanitiaTab from './detail-tabs/TabPanitia';
import DetailRundownTab from './detail-tabs/TabRundown';
import DetailRabTab from './detail-tabs/TabRAB';
import DetailDokumentasiTab from './detail-tabs/TabDokumentasi';
import DetailLpjTab from './detail-tabs/TabLPJ';

const DEFAULT_TUJUAN = [];

function getDefaultDeskripsi(proker) {
  return proker?.description || '';
}

function getDefaultPanitia() {
  return [];
}

function getDefaultRundown() {
  return [];
}

function getDefaultRabBreakdown() {
  return [];
}

function ReceiptPreviewModal({ previewRabReceipt, onClose }) {
  if (!previewRabReceipt) return null;
  return (
    <Dialog open={!!previewRabReceipt} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[92vw] sm:max-w-md p-4 sm:p-5 rounded-3xl border border-slate-200 shadow-2xl">
        <DialogHeader className="pb-2 border-b border-slate-100">
          <DialogTitle className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <Receipt className="w-4 h-4 text-emerald-600" />
            <span>Bukti Pembayaran: {previewRabReceipt.pos}</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500">
            Nominal Biaya: {formatRupiah(previewRabReceipt.subtotal)}
          </DialogDescription>
        </DialogHeader>
        <div className="py-3 flex items-center justify-center">
          {previewRabReceipt.photo && String(previewRabReceipt.photo).startsWith('data:image') ? (
            <img 
              src={previewRabReceipt.photo} 
              alt={previewRabReceipt.name} 
              className="max-h-80 w-auto rounded-xl object-contain border border-slate-200 shadow-xs"
            />
          ) : (
            <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200 w-full">
              <Receipt className="w-12 h-12 text-emerald-600 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-800">{previewRabReceipt.name}</p>
              <p className="text-[11px] text-slate-500 mt-1">Dokumen bukti pembayaran terlampir sah</p>
            </div>
          )}
        </div>
        <DialogFooter className="pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition cursor-pointer text-center"
          >
            Tutup Pratinjau
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function DetailProkerModal({ 
  isOpen, 
  onClose, 
  proker: prokerProp, 
  onAuditLPJ, 
  onReviewProposal,
  onPrintRundown
}) {
  const { ormawas, updateProkerDetails, toggleProposalRevisionItem } = useStore(useShallow(state => ({ ormawas: state.ormawas, updateProkerDetails: state.updateProkerDetails, toggleProposalRevisionItem: state.toggleProposalRevisionItem })));
  const prokerFromStore = useStore(state => state.prokers.find(p => p.id === prokerProp?.id));
  const proker = prokerFromStore || prokerProp;
  const [activeTab, setActiveTab] = useState('deskripsi'); // 'deskripsi' | 'panitia' | 'rundown' | 'rab' | 'lpj'

  // Local states for editing Deskripsi & Tujuan
  const [isEditingDeskripsi, setIsEditingDeskripsi] = useState(false);
  const [deskripsiText, setDeskripsiText] = useState(() => getDefaultDeskripsi(proker));
  const [tujuanItems, setTujuanItems] = useState(DEFAULT_TUJUAN);
  const [newTujuanInput, setNewTujuanInput] = useState('');

  // Local states for Kepanitiaan
  const [panitiaItems, setPanitiaItems] = useState(() => getDefaultPanitia(proker));
  const [isAddingPanitia, setIsAddingPanitia] = useState(false);
  const [newPanitia, setNewPanitia] = useState({ role: '', name: '', nim: '', division: '', contact: '' });

  // Local states for Rundown
  const [rundownItems, setRundownItems] = useState(() => getDefaultRundown(proker));
  const [isAddingRundown, setIsAddingRundown] = useState(false);
  const [newRundownList, setNewRundownList] = useState([{ time: '', session: '', pic: '', note: '' }]);
  const [customDays, setCustomDays] = useState([1]);
  const [selectedDay, setSelectedDay] = useState('all'); // 'all' | 1 | 2 ...
  const [formTargetDay, setFormTargetDay] = useState(1);

  // Available days: distinct days from items + customDays + [1]
  const availableDays = Array.from(new Set([
    ...rundownItems.map(r => Number(r.day) || 1),
    ...customDays,
    1
  ])).sort((a, b) => a - b);

  // Local states for RAB
  const [rabItems, setRabItems] = useState(() => getDefaultRabBreakdown(proker));
  const [isAddingRab, setIsAddingRab] = useState(false);
  const [newRab, setNewRab] = useState({
    pos: '',
    desc: '',
    subtotal: '',
    link: '',
    receiptPhoto: null,
    receiptName: '',
    receiptSize: ''
  });
  const [previewRabReceipt, setPreviewRabReceipt] = useState(null);
  const rabReceiptInputRef = useRef(null);

  // Local states for Dokumentasi (Foto & Video)
  const [mediaItems, setMediaItems] = useState(proker?.documentation || proker?.media || []);
  const tabContentRef = useRef(null);

  useEffect(() => {
    if (tabContentRef.current) {
      tabContentRef.current.scrollTop = 0;
    }
  }, [activeTab]);

  const handleRabReceiptChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('Ukuran berkas bukti pembayaran terlalu besar! Maksimal 5 MB.');
      return;
    }

    const sizeInKb = Math.round(file.size / 1024);
    const sizeStr = sizeInKb > 1024 ? `${(sizeInKb / 1024).toFixed(1)} MB` : `${sizeInKb} KB`;

    const reader = new FileReader();
    reader.onload = (event) => {
      setNewRab(prev => ({
        ...prev,
        receiptPhoto: event.target.result,
        receiptName: file.name,
        receiptSize: sizeStr
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveRabReceipt = () => {
    setNewRab(prev => ({
      ...prev,
      receiptPhoto: null,
      receiptName: '',
      receiptSize: ''
    }));
    if (rabReceiptInputRef.current) rabReceiptInputRef.current.value = '';
  };

  // Sync state whenever proker changes
  useEffect(() => {
    if (proker) {
      setDeskripsiText(proker.description || getDefaultDeskripsi(proker));
      setTujuanItems(proker.tujuan || DEFAULT_TUJUAN);
      setPanitiaItems(proker.kepanitiaan || getDefaultPanitia(proker));
      setRundownItems(proker.rundown || getDefaultRundown(proker));
      setRabItems(proker.rabBreakdown || getDefaultRabBreakdown(proker));
      setMediaItems(proker.documentation || proker.media || []);
      setIsEditingDeskripsi(false);
      setIsAddingPanitia(false);
      setIsAddingRundown(false);
      setIsAddingRab(false);
      setNewRundownList([{ time: '', session: '', pic: '', note: '' }]);
      setSelectedDay('all');
      setFormTargetDay(1);
      const daysInProker = Array.from(new Set((proker.rundown || getDefaultRundown(proker)).map(r => Number(r.day) || 1)));
      setCustomDays(daysInProker.length > 0 ? daysInProker : [1]);
    }
  }, [proker]);

  if (!isOpen || !proker) return null;

  const ormawa = ormawas.find(o => o.id === proker.ormawaId) || {
    name: proker.ormawaId?.toUpperCase() || 'Ormawa',
    shortName: proker.ormawaId?.toUpperCase() || 'Ormawa',
    color: { primary: '#DC2626', bg: 'bg-red-50 text-red-700 border-red-200' },
    logo: ''
  };

  const totalRabCurrent = rabItems.reduce((acc, curr) => acc + (Number(curr.subtotal) || 0), 0) || proker.rab || 0;
  const realisasiDana = proker.realisasiDana || 0;
  const selisihRab = totalRabCurrent - realisasiDana;

  const lpjDeadline = proker.lpj?.deadlineDate ? formatDateIndo(proker.lpj.deadlineDate) : '1 bulan setelah acara';
  const isLPJUploaded = !!proker.lpj?.fileName;
  const isLPJOverdue = !isLPJUploaded && proker.lpj?.deadlineDate && new Date() > new Date(proker.lpj.deadlineDate);

  const statusBadge = getStatusBadge(proker.status);

  // --- Handlers: Deskripsi & Tujuan ---
  const handleSaveDeskripsiTujuan = () => {
    const cleanedTujuan = tujuanItems.filter(t => t.trim().length > 0);
    updateProkerDetails(proker.id, {
      description: deskripsiText.trim(),
      tujuan: cleanedTujuan
    });
    setTujuanItems(cleanedTujuan);
    setIsEditingDeskripsi(false);
  };

  const handleAddTujuan = () => {
    if (!newTujuanInput.trim()) return;
    setTujuanItems([...tujuanItems, newTujuanInput.trim()]);
    setNewTujuanInput('');
  };

  const handleDeleteTujuan = (idx) => {
    setTujuanItems(tujuanItems.filter((_, i) => i !== idx));
  };

  // --- Handlers: Kepanitiaan ---
  const handleAddPanitia = (e) => {
    e.preventDefault();
    if (!newPanitia.name.trim() || !newPanitia.role.trim()) {
      alert('Nama dan Jabatan Panitia wajib diisi!');
      return;
    }
    const updated = [...panitiaItems, {
      role: newPanitia.role.trim(),
      name: newPanitia.name.trim(),
      nim: newPanitia.nim?.trim() || '',
      division: newPanitia.division.trim() || 'Panitia Pelaksana',
      contact: newPanitia.contact.trim() || '0812-xxxx-xxxx'
    }];
    setPanitiaItems(updated);
    updateProkerDetails(proker.id, { kepanitiaan: updated });
    setNewPanitia({ role: '', name: '', nim: '', division: '', contact: '' });
    setIsAddingPanitia(false);
  };

  const handleDeletePanitia = (idx) => {
    const updated = panitiaItems.filter((_, i) => i !== idx);
    setPanitiaItems(updated);
    updateProkerDetails(proker.id, { kepanitiaan: updated });
  };

  // --- Handlers: Rundown ---
  const handleAddDay = () => {
    const nextDay = Math.max(...availableDays, 0) + 1;
    setCustomDays(prev => [...prev, nextDay]);
    setSelectedDay(nextDay);
    setFormTargetDay(nextDay);
    setIsAddingRundown(true);
    setNewRundownList([{ time: '', session: '', pic: '', note: '' }]);
  };

  const handleDeleteDay = (dayToDelete) => {
    if (dayToDelete === 1 && availableDays.length === 1) {
      alert('Hari 1 adalah hari utama kegiatan dan tidak dapat dihapus.');
      return;
    }
    const updated = rundownItems.filter(r => (Number(r.day) || 1) !== dayToDelete);
    setRundownItems(updated);
    setCustomDays(prev => prev.filter(d => d !== dayToDelete));
    updateProkerDetails(proker.id, { rundown: updated });
    setSelectedDay('all');
  };

  const handlePrintRundown = () => {
    const docData = {
      type: 'rundown',
      proker,
      ormawa,
      title: proker.title,
      ormawaName: ormawa.name,
      groupedDays: availableDays.map(d => ({
        dayNum: d,
        items: rundownItems.filter(r => (Number(r.day) || 1) === d)
      }))
    };
    if (onPrintRundown) {
      onPrintRundown(docData);
    } else {
      window.print();
    }
  };

  const handleAddSessionRow = () => {
    setNewRundownList(prev => [
      ...prev,
      { time: '', session: '', pic: '', note: '' }
    ]);
  };

  const handleRemoveSessionRow = (index) => {
    if (newRundownList.length <= 1) return;
    setNewRundownList(prev => prev.filter((_, i) => i !== index));
  };

  const handleSessionChange = (index, field, value) => {
    setNewRundownList(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleAddRundown = (e) => {
    e.preventDefault();
    const filledSessions = newRundownList.filter(s => s.time.trim() || s.session.trim());
    if (filledSessions.length === 0) {
      alert('Harap isi minimal 1 sesi dengan Jam Pelaksanaan dan Nama Sesi!');
      return;
    }

    const hasIncomplete = newRundownList.some(s => (s.time.trim() && !s.session.trim()) || (!s.time.trim() && s.session.trim()));
    if (hasIncomplete) {
      alert('Terdapat sesi yang belum lengkap. Harap lengkapi Jam Pelaksanaan dan Nama Sesi, atau hapus baris yang kosong.');
      return;
    }

    const targetDayNumber = Number(formTargetDay) || 1;
    const formatted = filledSessions.map(s => ({
      day: targetDayNumber,
      time: s.time.trim(),
      session: s.session.trim(),
      pic: s.pic.trim() || 'Sie Acara',
      note: s.note.trim()
    }));

    const updated = [...rundownItems, ...formatted];
    setRundownItems(updated);
    updateProkerDetails(proker.id, { rundown: updated });
    setNewRundownList([{ time: '', session: '', pic: '', note: '' }]);
    setIsAddingRundown(false);
  };

  const handleDeleteRundown = (idx) => {
    const updated = rundownItems.filter((_, i) => i !== idx);
    setRundownItems(updated);
    updateProkerDetails(proker.id, { rundown: updated });
  };

  // --- Handlers: RAB ---
  const handleAddRab = (e) => {
    e.preventDefault();
    const rawSubtotal = Number(String(newRab.subtotal).replace(/\D/g, '')) || 0;
    if (!newRab.pos.trim() || rawSubtotal <= 0) {
      alert('Nama Pos Anggaran dan Jumlah Biaya wajib diisi!');
      return;
    }
    const updated = [...rabItems, {
      pos: newRab.pos.trim(),
      desc: newRab.desc.trim() || 'Biaya operasional kegiatan',
      subtotal: rawSubtotal,
      link: newRab.link?.trim() || '',
      receiptPhoto: newRab.receiptPhoto || null,
      receiptName: newRab.receiptName || '',
      receiptSize: newRab.receiptSize || ''
    }];
    setRabItems(updated);
    const calculatedTotal = updated.reduce((acc, curr) => acc + (curr.subtotal || 0), 0);
    updateProkerDetails(proker.id, { 
      rabBreakdown: updated,
      rab: calculatedTotal
    });
    setNewRab({
      pos: '',
      desc: '',
      subtotal: '',
      link: '',
      receiptPhoto: null,
      receiptName: '',
      receiptSize: ''
    });
    if (rabReceiptInputRef.current) rabReceiptInputRef.current.value = '';
    setIsAddingRab(false);
  };

  const handleDeleteRab = (idx) => {
    const updated = rabItems.filter((_, i) => i !== idx);
    setRabItems(updated);
    const calculatedTotal = updated.reduce((acc, curr) => acc + (curr.subtotal || 0), 0);
    updateProkerDetails(proker.id, { 
      rabBreakdown: updated,
      rab: calculatedTotal
    });
  };

  // --- Handlers: Dokumentasi (Foto & Video) ---
  const handleAddMedia = (newMedia) => {
    const incoming = Array.isArray(newMedia) ? newMedia : [newMedia];
    if (incoming.length === 0) return;
    const updated = [...incoming, ...mediaItems];
    setMediaItems(updated);
    updateProkerDetails(proker.id, { documentation: updated });
  };

  const handleDeleteMedia = (mediaId) => {
    const updated = mediaItems.filter(m => m.id !== mediaId);
    setMediaItems(updated);
    updateProkerDetails(proker.id, { documentation: updated });
  };

  const handleUpdateMediaBatch = (patchesById) => {
    if (!patchesById || Object.keys(patchesById).length === 0) return;
    const updated = mediaItems.map((m) => (patchesById[m.id] ? { ...m, ...patchesById[m.id] } : m));
    setMediaItems(updated);
    updateProkerDetails(proker.id, { documentation: updated });
  };

  return (
    <>
      <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
        <DialogContent className="w-[96vw] sm:max-w-4xl p-0 overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-2xl max-h-[92dvh] flex flex-col">
          {/* Header Proker */}
          <DialogHeader className="px-4 sm:px-6 pt-4 sm:pt-5 pb-3.5 border-b border-slate-100 bg-white space-y-2.5 shrink-0">
            <div className="flex items-center justify-between gap-2 pr-8">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                <span className={`text-[10px] font-bold tracking-wider px-2 py-0.5 rounded-full border ${ormawa.color?.bg || 'bg-red-50 text-red-700 border-red-200'}`}>
                  {ormawa.shortName}
                </span>
                {proker.divisi && proker.divisi !== 'Umum' && (
                  <span className="text-[11px] text-slate-500 font-medium">{proker.divisi}</span>
                )}
                <span className={`text-[10px] font-bold tracking-tight px-2 py-0.5 rounded-full border ${statusBadge.color}`}>
                  {statusBadge.label}
                </span>
              </div>

              <span className="text-xs font-extrabold text-slate-900 bg-slate-50 border border-slate-200/80 px-2.5 py-1 rounded-lg tabular-nums shrink-0">
                {formatRupiah(totalRabCurrent)}
              </span>
            </div>

            <DialogTitle className="text-base sm:text-xl font-black text-slate-900 tracking-tight leading-snug pr-6">
              {proker.title}
            </DialogTitle>

            {/* Quick Meta Strip (ringkas & lega) */}
            <div className="flex items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 flex-wrap">
              <span className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="tabular-nums">{formatShortDateRange(proker.startDate, proker.endDate)}</span>
              </span>
              {proker.location && (
                <span className="flex items-center gap-1.5 min-w-0 max-w-full" title={proker.location}>
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate max-w-[260px] sm:max-w-[340px]">{proker.location}</span>
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="tabular-nums">
                  {proker.targetAudience && proker.targetAudience !== 'Mahasiswa Fasilkom'
                    ? proker.targetAudience
                    : `${proker.targetPeserta || 0} Peserta`}
                </span>
              </span>
              <span className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{proker.pic || '-'}</span>
              </span>
            </div>
          </DialogHeader>

          {/* Tab Bar Navigation (label ringkas agar 6 tab muat rapi tanpa terpotong) */}
          <div className="px-3 sm:px-6 border-b border-slate-200/80 bg-white flex items-center gap-0.5 sm:gap-1 overflow-x-auto hide-scrollbar shrink-0 select-none">
            {[
              { id: 'deskripsi', label: 'Ringkasan', icon: FileText },
              { id: 'panitia', label: 'Panitia', icon: Users, badge: panitiaItems.length },
              { id: 'rundown', label: 'Rundown', icon: Clock, badge: rundownItems.length },
              { id: 'rab', label: 'RAB', icon: Wallet },
              { id: 'media', label: 'Dokumentasi', icon: Camera, badge: mediaItems.length },
              { id: 'lpj', label: 'LPJ', icon: FileCheck, highlight: isLPJOverdue }
            ].map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-h-[42px] py-2.5 px-2.5 sm:px-3 text-xs font-bold border-b-2 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer active:scale-95 ${
                    isActive 
                      ? 'border-slate-900 text-slate-900' 
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-slate-900' : 'text-slate-400'}`} />
                  <span className="tracking-tight">{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold tabular-nums leading-none ${
                      isActive ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {tab.badge}
                    </span>
                  )}
                  {tab.highlight && (
                    <span className="w-2 h-2 rounded-full bg-red-500" title="LPJ Terlambat" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Tab Contents */}
          <div ref={tabContentRef} className="flex-1 p-4 sm:p-6 text-xs overflow-y-auto space-y-4">
            {activeTab === 'deskripsi' && (
              <DetailOverviewTab
                proker={proker}
                isEditingDeskripsi={isEditingDeskripsi}
                setIsEditingDeskripsi={setIsEditingDeskripsi}
                deskripsiText={deskripsiText}
                setDeskripsiText={setDeskripsiText}
                defaultDeskripsi={getDefaultDeskripsi(proker)}
                tujuanItems={tujuanItems}
                setTujuanItems={setTujuanItems}
                defaultTujuan={DEFAULT_TUJUAN}
                newTujuanInput={newTujuanInput}
                setNewTujuanInput={setNewTujuanInput}
                handleSaveDeskripsiTujuan={handleSaveDeskripsiTujuan}
                handleDeleteTujuan={handleDeleteTujuan}
                handleAddTujuan={handleAddTujuan}
              />
            )}

            {activeTab === 'panitia' && (
              <DetailPanitiaTab
                panitiaItems={panitiaItems}
                isAddingPanitia={isAddingPanitia}
                setIsAddingPanitia={setIsAddingPanitia}
                newPanitia={newPanitia}
                setNewPanitia={setNewPanitia}
                handleAddPanitia={handleAddPanitia}
                handleDeletePanitia={handleDeletePanitia}
              />
            )}

            {activeTab === 'rundown' && (
              <DetailRundownTab
                rundownItems={rundownItems}
                isAddingRundown={isAddingRundown}
                setIsAddingRundown={setIsAddingRundown}
                newRundownList={newRundownList}
                setNewRundownList={setNewRundownList}
                availableDays={availableDays}
                selectedDay={selectedDay}
                setSelectedDay={setSelectedDay}
                formTargetDay={formTargetDay}
                setFormTargetDay={setFormTargetDay}
                handleAddDay={handleAddDay}
                handleDeleteDay={handleDeleteDay}
                handleAddSessionRow={handleAddSessionRow}
                handleRemoveSessionRow={handleRemoveSessionRow}
                handleSessionChange={handleSessionChange}
                handleAddRundown={handleAddRundown}
                handleDeleteRundown={handleDeleteRundown}
                handlePrintRundown={handlePrintRundown}
              />
            )}

            {activeTab === 'rab' && (
              <DetailRabTab
                prokerId={proker.id}
                totalRabCurrent={totalRabCurrent}
                realisasiDana={realisasiDana}
                hasLpj={isLPJUploaded || realisasiDana > 0}
                funding={proker.funding}
                onSaveFunding={(nextFunding) => updateProkerDetails(proker.id, { funding: nextFunding })}
                rabItems={rabItems}
                isAddingRab={isAddingRab}
                setIsAddingRab={setIsAddingRab}
                newRab={newRab}
                setNewRab={setNewRab}
                rabReceiptInputRef={rabReceiptInputRef}
                handleRabReceiptChange={handleRabReceiptChange}
                handleRemoveRabReceipt={handleRemoveRabReceipt}
                handleAddRab={handleAddRab}
                handleDeleteRab={handleDeleteRab}
                setPreviewRabReceipt={setPreviewRabReceipt}
              />
            )}

            {activeTab === 'media' && (
              <DetailDokumentasiTab
                proker={proker}
                mediaItems={mediaItems}
                onAddMedia={handleAddMedia}
                onDeleteMedia={handleDeleteMedia}
                onUpdateMediaBatch={handleUpdateMediaBatch}
              />
            )}

            {activeTab === 'lpj' && (
              <DetailLpjTab
                proker={proker}
                isLPJUploaded={isLPJUploaded}
                isLPJOverdue={isLPJOverdue}
                lpjDeadline={lpjDeadline}
                onAuditLPJ={onAuditLPJ}
                onReviewProposal={onReviewProposal}
                toggleProposalRevisionItem={toggleProposalRevisionItem}
              />
            )}
          </div>

          {/* Modal Footer */}
          <DialogFooter className="px-4 sm:px-6 py-3 border-t border-slate-100 bg-slate-50/50 flex flex-row items-center justify-between gap-2 shrink-0">
            <span className="text-[11px] text-slate-400 font-medium hidden sm:inline tracking-normal">
              AUDITMAWA DPM FASILKOM • Rincian Program Kerja
            </span>
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto min-h-[40px] h-10 px-5 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white transition shadow-xs cursor-pointer text-center active:scale-95 tracking-tight"
            >
              Tutup
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Pratinjau Foto Bukti Pembayaran RAB */}
      <ReceiptPreviewModal
        previewRabReceipt={previewRabReceipt}
        onClose={() => setPreviewRabReceipt(null)}
      />
    </>
  );
}
