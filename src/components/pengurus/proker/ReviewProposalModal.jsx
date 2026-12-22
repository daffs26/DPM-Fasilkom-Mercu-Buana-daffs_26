import React, { useState } from 'react';
import { useStore } from '@/store/useStore';
import { useShallow } from 'zustand/react/shallow';
import { 
  X, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  AlertTriangle, 
  Download, 
  Plus, 
  Trash2, 
  CheckSquare, 
  Square,
  ListTodo,
  Calendar,
  Clock,
  MapPin,
  Wallet
} from 'lucide-react';
import { formatRupiah, formatDateIndo } from '@/utils/formatters';

export default function ReviewProposalModal({ isOpen, onClose, proker }) {
  const { 
    reviewProposal, 
    addProposalRevisionItem, 
    toggleProposalRevisionItem, 
    deleteProposalRevisionItem,
    currentUser
  } = useStore(useShallow(state => ({ 
    reviewProposal: state.reviewProposal, 
    addProposalRevisionItem: state.addProposalRevisionItem, 
    toggleProposalRevisionItem: state.toggleProposalRevisionItem, 
    deleteProposalRevisionItem: state.deleteProposalRevisionItem, 
    currentUser: state.currentUser
  })));

  const isGuest = !currentUser || currentUser?.role === 'guest' || currentUser?.role === 'civitas';

  const [noteText, setNoteText] = useState('');
  const [newRevisionInput, setNewRevisionInput] = useState('');
  const [isDownloaded, setIsDownloaded] = useState(false);
  const [actionWarning, setActionWarning] = useState('');

  if (!isOpen || !proker) return null;

  const proposal = proker.proposal;
  const revisionItems = proposal?.revisionItems || [];
  const totalItems = revisionItems.length;
  const completedItems = revisionItems.filter(i => i.completed).length;
  const pendingItems = totalItems - completedItems;
  const progressPercent = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

  const handleAddRevisionItem = (textToAdd) => {
    const text = (textToAdd || newRevisionInput).trim();
    if (!text) return;
    addProposalRevisionItem(proker.id, text);
    setNewRevisionInput('');
    setActionWarning('');
  };

  const handleDownload = () => {
    if (isGuest) return;
    setIsDownloaded(true);
    setTimeout(() => setIsDownloaded(false), 2500);

    if (proker?.proposal?.fileUrl) {
      window.open(proker.proposal.fileUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    const fileName = proker?.proposal?.fileName || `${proker?.title || 'Proposal'}_Kegiatan.pdf`;
    const blob = new Blob([
      `BERKAS PROPOSAL RESMI DPM FASILKOM\n\n` +
      `Program Kerja: ${proker?.title || '-'}\n` +
      `Ormawa: ${(proker?.ormawaId || 'Ormawa').toUpperCase()}\n` +
      `Pelaksanaan: ${proker?.startDate || '-'}\n` +
      `RAB: Rp ${(proker?.rab || 0).toLocaleString('id-ID')}\n` +
      `Status: ${proker?.status || 'draft'}\n`
    ], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName.endsWith('.pdf') ? fileName : `${fileName}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleAction = (status) => {
    if (status === 'approved' && pendingItems > 0) {
      if (!actionWarning) {
        setActionWarning(`Terdapat ${pendingItems} butir revisi yang belum diselesaikan. Klik sekali lagi jika yakin menyetujui.`);
        return;
      }
    }

    reviewProposal(proker.id, status, noteText);
    setNoteText('');
    setNewRevisionInput('');
    setActionWarning('');
    onClose();
  };

  // Ormawa label
  const ormawaName = (proker.ormawaId || 'Ormawa').toUpperCase();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn">
      <div className="bg-white w-[94vw] sm:w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden max-h-[92vh] flex flex-col">
        
        {/* ======================================================== */}
        {/* MODAL HEADER: BERSIH & BERWIBAWA                        */}
        {/* ======================================================== */}
        <div className="p-5 sm:p-6 border-b border-slate-100 flex items-start justify-between bg-slate-50/80 shrink-0 gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-red-700 bg-red-100/70 border border-red-200/80 px-2.5 py-0.5 rounded-full">
                DPM FASILKOM
              </span>
              <span className="text-xs text-slate-500 font-bold truncate">
                Review &amp; Verifikasi Proposal
              </span>
            </div>

            <h3 className="text-base sm:text-lg font-black text-slate-900 tracking-tight mt-1.5 leading-snug">
              {proker.title}
            </h3>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] sm:text-xs text-slate-500 font-medium">
              <span>Ormawa: <strong className="text-slate-800">{ormawaName}</strong></span>
              <span>•</span>
              <span>Divisi: <strong className="text-slate-700">{proker.divisi || 'Umum'}</strong></span>
              <span>•</span>
              <span>PJ: <strong className="text-slate-700">{proker.pic || '-'}</strong></span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white border border-slate-200 text-slate-400 hover:text-slate-800 hover:bg-slate-100 flex items-center justify-center transition shrink-0 cursor-pointer shadow-2xs active:scale-95"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ======================================================== */}
        {/* KONTEN UTAMA SCROLLABLE                                 */}
        {/* ======================================================== */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4 text-xs">
          
          {/* Ringkasan Parameter Kegiatan (Event Overview Bar) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-2xl bg-slate-50/80 border border-slate-200/80">
            <div className="flex items-start gap-2">
              <Calendar className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <span className="text-[10px] text-slate-400 font-medium block">Tanggal</span>
                <span className="text-xs font-bold text-slate-800 truncate block">
                  {proker.startDate ? formatDateIndo(proker.startDate, { day: 'numeric', month: 'short' }) : 'Belum diatur'}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <span className="text-[10px] text-slate-400 font-medium block">Waktu</span>
                <span className="text-xs font-bold text-slate-800 truncate block">
                  {proker.time || '09:00 WIB'}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <span className="text-[10px] text-slate-400 font-medium block">Lokasi</span>
                <span className="text-xs font-bold text-slate-800 truncate block" title={proker.location}>
                  {proker.location || 'Fasilkom Meruya'}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2">
              <Wallet className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <span className="text-[10px] text-slate-400 font-medium block">Estimasi Dana</span>
                <span className="text-xs font-bold text-slate-800 truncate block">
                  {proker.rab ? formatRupiah(proker.rab) : (proker.tag || 'Kas Ormawa')}
                </span>
              </div>
            </div>
          </div>

          {/* Kartu Berkas Proposal & Indikator Batas Waktu (Ideal H-2 s.d. H-1 bln, maks. H-5) */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-2xl bg-red-50 text-red-600 border border-red-100 flex items-center justify-center shrink-0 shadow-2xs">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-extrabold text-slate-900 text-xs truncate">
                    {proposal?.fileName || 'Proposal_Kegiatan.pdf'}
                  </p>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${
                    proposal?.isDadakan 
                      ? 'bg-amber-50 text-amber-800 border-amber-200' 
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  }`}>
                    {proposal?.isDadakan ? 'Mendekati Hari-H (< 14 Hari)' : 'Tepat Waktu (≥ 14 Hari)'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Diunggah: {proposal?.uploadDate || '12 Okt 2026'} • {proposal?.fileSize || '2.4 MB'}
                </p>
              </div>
            </div>

            {!isGuest ? (
              <button
                type="button"
                onClick={handleDownload}
                className={`flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition shadow-2xs shrink-0 cursor-pointer active:scale-95 ${
                  isDownloaded 
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700' 
                    : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>{isDownloaded ? '✓ Berkas Diunduh' : 'Unduh Berkas'}</span>
              </button>
            ) : (
              <span className="inline-flex items-center justify-center px-3 py-2 rounded-xl text-[11px] font-bold bg-slate-100 border border-slate-200 text-slate-500 shrink-0">
                Berkas Khusus Pengurus
              </span>
            )}
          </div>

          {/* ======================================================== */}
          {/* CARD FORM CATATAN REVISI (TERSTRUKTUR & RAPI)             */}
          {/* ======================================================== */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-2xs space-y-3.5">
            
            {/* Header Seksi Revisi */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-700 border border-amber-200/80 flex items-center justify-center shrink-0">
                  <ListTodo className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-extrabold text-xs text-slate-900 leading-tight">
                    Catatan Butir Revisi
                  </h4>
                  <p className="text-[11px] text-slate-400 font-normal">
                    Poin evaluasi proposal yang wajib ditindaklanjuti oleh ormawa.
                  </p>
                </div>
              </div>

              {totalItems > 0 && (
                <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border self-start sm:self-auto ${
                  pendingItems === 0 
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}>
                  {completedItems} dari {totalItems} Selesai ({progressPercent}%)
                </span>
              )}
            </div>

            {/* Progress Bar Jika Ada Item */}
            {totalItems > 0 && (
              <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                <div 
                  className={`h-full transition-all duration-300 ${pendingItems === 0 ? 'bg-emerald-500' : 'bg-amber-500'}`}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            )}

            {/* Daftar Poin Revisi */}
            {totalItems > 0 ? (
              <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                {revisionItems.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className={`p-3 rounded-xl border transition-all flex items-start justify-between gap-2.5 ${
                      item.completed 
                        ? 'bg-emerald-50/40 border-emerald-200 text-slate-500' 
                        : 'bg-slate-50/60 border-slate-200/90 text-slate-900 shadow-2xs'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleProposalRevisionItem(proker.id, item.id)}
                      className="mt-0.5 text-slate-400 hover:text-emerald-600 transition shrink-0 cursor-pointer"
                      title={item.completed ? 'Tandai belum selesai' : 'Tandai sudah diperbaiki'}
                    >
                      {item.completed ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 hover:text-amber-600" />
                      )}
                    </button>

                    <div className="flex-1 min-w-0">
                      <p className={`text-xs font-semibold leading-snug ${item.completed ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                        {item.text}
                      </p>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-1">
                        <span>Oleh: {item.addedBy || 'DPM'}</span>
                        <span>•</span>
                        <span>{item.date || 'Hari ini'}</span>
                        {item.completed && (
                          <span className="text-emerald-700 font-bold bg-emerald-100/60 px-1.5 py-0.2 rounded">
                            ✓ Telah Diperbaiki
                          </span>
                        )}
                      </div>
                    </div>

                    {!isGuest && (
                      <button
                        type="button"
                        onClick={() => deleteProposalRevisionItem(proker.id, item.id)}
                        className="p-1 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition shrink-0 cursor-pointer"
                        title="Hapus butir revisi"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-5 px-4 text-center bg-slate-50/60 rounded-xl border border-slate-200/70 text-slate-500 text-xs">
                <p className="font-semibold text-slate-700">Belum ada catatan butir revisi.</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Tulis poin perbaikan baru di bawah atau klik salah satu rekomendasi cepat.</p>
              </div>
            )}

            {/* Input Bar Tambah Poin Baru */}
            {!isGuest && (
              <div className="space-y-3 pt-1">
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAddRevisionItem();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={newRevisionInput}
                    onChange={(e) => setNewRevisionInput(e.target.value)}
                    placeholder="Tulis catatan revisi (contoh: Lampirkan rincian konsumsi di RAB)..."
                    className="flex-1 bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900 shadow-2xs"
                  />
                  <button
                    type="submit"
                    disabled={!newRevisionInput.trim()}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs shadow-xs transition flex items-center gap-1.5 shrink-0 cursor-pointer active:scale-95"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Poin</span>
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Form Input Catatan Tambahan / Pesan Pengantar */}
          {!isGuest && (
            <div className="space-y-1.5">
              <label className="font-extrabold text-slate-800 block text-xs">
                Catatan Tambahan (Opsional)
              </label>
              <textarea
                rows={2}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Tambahkan pesan pengantar atau batas waktu perbaikan untuk ormawa..."
                className="w-full bg-slate-50/80 border border-slate-200 rounded-2xl p-3 text-slate-800 text-xs focus:bg-white focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900 shadow-2xs"
              />
            </div>
          )}

          {/* Peringatan Konfirmasi Revisi Menggantung */}
          {actionWarning && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl flex items-center gap-2.5 text-amber-900 animate-fadeIn">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <p className="text-xs font-semibold text-amber-800 flex-1 leading-snug">
                {actionWarning}
              </p>
            </div>
          )}
        </div>

        {/* ======================================================== */}
        {/* MODAL FOOTER: ACTION CONTROLS                           */}
        {/* ======================================================== */}
        <div className="p-4 sm:p-5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-3 bg-slate-50/80 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer flex items-center justify-center active:scale-95"
          >
            Tutup
          </button>
          
          {!isGuest && (
            <div className="w-full sm:w-auto flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleAction('revisi')}
                className="flex-1 sm:flex-none min-h-[40px] flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-xs transition cursor-pointer active:scale-95"
              >
                <AlertCircle className="w-4 h-4" />
                <span>Ajukan Revisi</span>
              </button>

              <button
                type="button"
                onClick={() => handleAction('approved')}
                className="flex-1 sm:flex-none min-h-[40px] flex items-center justify-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-700/20 transition cursor-pointer active:scale-95"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Setujui Proposal</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
