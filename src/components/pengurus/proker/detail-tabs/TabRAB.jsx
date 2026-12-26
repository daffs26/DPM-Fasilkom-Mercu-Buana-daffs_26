import React, { useState, useEffect } from 'react';
import { useStore } from '@/store/useStore';
import { 
  Plus, 
  X, 
  Link2, 
  Receipt, 
  UploadCloud, 
  Trash2, 
  ExternalLink,
  Info,
  Save,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { formatRupiah } from '@/utils/formatters';

const FUNDING_STATUS_OPTIONS = [
  { id: 'belum_cair', label: 'Belum Cair', badgeCls: 'bg-amber-50 text-amber-800 border-amber-200' },
  { id: 'cair_sebagian', label: 'Cair Sebagian', badgeCls: 'bg-sky-50 text-sky-800 border-sky-200' },
  { id: 'sudah_cair', label: 'Sudah Cair', badgeCls: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
];

const TEMP_SOURCE_OPTIONS = [
  'Kas Internal Ormawa',
  'Dana Talangan Panitia',
  'Sisa Proker Sebelumnya',
];

export default function DetailRabTab({
  prokerId,
  totalRabCurrent,
  realisasiDana,
  hasLpj = false,
  funding = null,
  onSaveFunding,
  rabItems,
  isAddingRab,
  setIsAddingRab,
  newRab,
  setNewRab,
  rabReceiptInputRef,
  handleRabReceiptChange,
  handleRemoveRabReceipt,
  handleAddRab,
  handleDeleteRab,
  setPreviewRabReceipt
}) {
  const currentUser = useStore(state => state.currentUser);
  const isGuest = !currentUser || currentUser?.role === 'guest' || currentUser?.role === 'civitas';

  const currentStatus = funding?.status || 'belum_cair';
  const currentDisbursedAmount = Number(funding?.disbursedAmount) || 0;
  const currentDisbursedDate = funding?.disbursedDate || '';
  const currentTempSource = funding?.tempSource || '';
  const currentNote = funding?.note || '';

  const [isEditingFunding, setIsEditingFunding] = useState(false);
  const [draftStatus, setDraftStatus] = useState(currentStatus);
  const [draftAmount, setDraftAmount] = useState(
    currentDisbursedAmount > 0 ? currentDisbursedAmount.toLocaleString('id-ID') : ''
  );
  const [draftDate, setDraftDate] = useState(currentDisbursedDate);
  const [draftTempSource, setDraftTempSource] = useState(currentTempSource);
  const [draftNote, setDraftNote] = useState(currentNote);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDraftStatus(funding?.status || 'belum_cair');
    const amt = Number(funding?.disbursedAmount) || 0;
    setDraftAmount(amt > 0 ? amt.toLocaleString('id-ID') : '');
    setDraftDate(funding?.disbursedDate || '');
    setDraftTempSource(funding?.tempSource || '');
    setDraftNote(funding?.note || '');
    setIsEditingFunding(false);
    setSavedNotice(false);
  }, [prokerId, funding]);

  const statusMeta = FUNDING_STATUS_OPTIONS.find((s) => s.id === currentStatus) || FUNDING_STATUS_OPTIONS[0];
  const isDisbursed = currentStatus === 'cair_sebagian' || currentStatus === 'sudah_cair';
  const effectiveDisbursed =
    currentStatus === 'sudah_cair' && currentDisbursedAmount <= 0
      ? totalRabCurrent
      : currentDisbursedAmount;
  const hasRealisasi = hasLpj || realisasiDana > 0;
  const selisihDariDanaCair = effectiveDisbursed - realisasiDana;

  const handleSaveFundingClick = (e) => {
    e.preventDefault();
    const numericAmt = Number(String(draftAmount || '').replace(/\D/g, '')) || 0;
    const nextFunding = {
      status: draftStatus,
      disbursedAmount:
        draftStatus === 'belum_cair'
          ? 0
          : numericAmt || (draftStatus === 'sudah_cair' ? totalRabCurrent : 0),
      disbursedDate: draftStatus === 'belum_cair' ? '' : draftDate,
      tempSource: draftStatus === 'belum_cair' ? draftTempSource.trim() : '',
      note: draftNote.trim(),
    };
    onSaveFunding?.(nextFunding);
    setIsEditingFunding(false);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="space-y-4">
      {/* Ringkasan Finansial Jujur: 2 angka utama + 1 kartu status dinamis */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl">
          <span className="text-[10px] font-bold text-slate-600 uppercase block">RAB Proposal</span>
          <span className="font-black text-sm text-slate-900 mt-0.5 block tabular-nums">
            {formatRupiah(totalRabCurrent)}
          </span>
          <span className="text-[10px] text-slate-500 mt-0.5 block">Rencana pengajuan awal</span>
        </div>

        <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl">
          <span className="text-[10px] font-bold text-slate-600 uppercase block">Realisasi LPJ</span>
          <span className="font-black text-sm text-slate-900 mt-0.5 block tabular-nums">
            {hasRealisasi ? formatRupiah(realisasiDana) : 'Menunggu LPJ'}
          </span>
          <span className="text-[10px] text-slate-500 mt-0.5 block">
            {hasRealisasi ? 'Pengeluaran riil kegiatan' : 'Diisi setelah laporan masuk'}
          </span>
        </div>

        {!isDisbursed ? (
          <div className="p-3.5 bg-amber-50/70 border border-amber-200/80 rounded-2xl">
            <span className="text-[10px] font-bold text-amber-700 uppercase block">Status Dana Kampus</span>
            <span className="font-black text-sm text-amber-950 mt-0.5 block">
              {statusMeta.label}
            </span>
            <span className="text-[10px] text-amber-800 mt-0.5 block">
              {currentTempSource ? `Sementara: ${currentTempSource}` : 'Menunggu pencairan kampus'}
            </span>
          </div>
        ) : hasRealisasi ? (
          <div className={`p-3.5 rounded-2xl border ${
            selisihDariDanaCair < 0
              ? 'bg-rose-50/70 border-rose-200/80'
              : 'bg-emerald-50/70 border-emerald-200/80'
          }`}>
            <span className={`text-[10px] font-bold uppercase block ${
              selisihDariDanaCair < 0 ? 'text-rose-700' : 'text-emerald-700'
            }`}>
              {selisihDariDanaCair < 0 ? 'Selisih / Kurang' : 'Sisa Dana Cair'}
            </span>
            <span className={`font-black text-sm mt-0.5 block tabular-nums ${
              selisihDariDanaCair < 0 ? 'text-rose-950' : 'text-emerald-950'
            }`}>
              {formatRupiah(Math.abs(selisihDariDanaCair))}
            </span>
            <span className={`text-[10px] mt-0.5 block ${
              selisihDariDanaCair < 0 ? 'text-rose-800' : 'text-emerald-800'
            }`}>
              {statusMeta.label} ({formatRupiah(effectiveDisbursed)})
            </span>
          </div>
        ) : (
          <div className="p-3.5 bg-emerald-50/70 border border-emerald-200/80 rounded-2xl">
            <span className="text-[10px] font-bold text-emerald-700 uppercase block">Dana Cair Kampus</span>
            <span className="font-black text-sm text-emerald-950 mt-0.5 block tabular-nums">
              {formatRupiah(effectiveDisbursed)}
            </span>
            <span className="text-[10px] text-emerald-800 mt-0.5 block">{statusMeta.label}</span>
          </div>
        )}
      </div>

      {/* Catatan pengalihan / keterangan dana (hanya tampil jika diisi pengurus) */}
      {currentNote && (
        <div className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-700 flex items-start gap-2">
          <Info className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
          <span>{currentNote}</span>
        </div>
      )}

      {/* Panel Kontrol Pencairan Dana (Khusus Pengurus) */}
      {!isGuest && onSaveFunding && (
        <div className="rounded-2xl border border-slate-200/80 bg-white overflow-hidden">
          <button
            type="button"
            onClick={() => setIsEditingFunding((prev) => !prev)}
            className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-50 transition cursor-pointer"
          >
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold text-slate-800">Status Pencairan Dana Kampus</span>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusMeta.badgeCls}`}>
                {statusMeta.label}
              </span>
              {!isGuest && isDisbursed && currentDisbursedDate && (
                <span className="text-[10px] text-slate-500 tabular-nums">
                  Cair: {currentDisbursedDate}
                </span>
              )}
              {savedNotice && (
                <span className="text-[10px] font-bold text-emerald-700">Tersimpan</span>
              )}
            </div>
            {isEditingFunding ? (
              <ChevronUp className="w-4 h-4 text-slate-500" />
            ) : (
              <ChevronDown className="w-4 h-4 text-slate-500" />
            )}
          </button>

          {isEditingFunding && (
            <form onSubmit={handleSaveFundingClick} className="p-3.5 border-t border-slate-100 bg-slate-50/50 space-y-3">
              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1.5">Status Pencairan</label>
                <div className="inline-flex p-0.5 bg-slate-100 rounded-xl border border-slate-200/80 gap-0.5 flex-wrap">
                  {FUNDING_STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDraftStatus(opt.id)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                        draftStatus === opt.id
                          ? 'bg-white text-slate-900 shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {draftStatus === 'belum_cair' ? (
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1.5">
                    Sumber Pembiayaan Sementara <span className="font-normal text-slate-400">(opsional)</span>
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {TEMP_SOURCE_OPTIONS.map((src) => {
                      const active = draftTempSource === src;
                      return (
                        <button
                          key={src}
                          type="button"
                          onClick={() => setDraftTempSource(active ? '' : src)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer ${
                            active
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {src}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Nominal Dana Cair (Rp)
                    </label>
                    <input
                      type="text"
                      value={draftAmount}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/\D/g, '');
                        setDraftAmount(raw ? Number(raw).toLocaleString('id-ID') : '');
                      }}
                      placeholder={totalRabCurrent > 0 ? totalRabCurrent.toLocaleString('id-ID') : '0'}
                      className="w-full h-9 bg-white border border-slate-200 rounded-xl px-3 text-xs text-slate-900 font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 block mb-1">
                      Tanggal Cair <span className="font-normal text-slate-400">(opsional, khusus pengurus)</span>
                    </label>
                    <input
                      type="date"
                      value={draftDate}
                      onChange={(e) => setDraftDate(e.target.value)}
                      className="w-full h-9 bg-white border border-slate-200 rounded-xl px-3 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">
                  Catatan / Pengalihan Dana <span className="font-normal text-slate-400">(opsional, tampil ringkas ke publik)</span>
                </label>
                <input
                  type="text"
                  value={draftNote}
                  onChange={(e) => setDraftNote(e.target.value)}
                  placeholder="Contoh: Dana cair susulan dialihkan untuk proker berikutnya"
                  className="w-full h-9 bg-white border border-slate-200 rounded-xl px-3 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/15 focus:border-slate-900"
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditingFunding(false)}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan Status</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Action Tambah Pos RAB */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <h5 className="font-bold text-xs text-slate-900">Rincian Pos Pengeluaran RAB</h5>
        {!isGuest && (
          <button
            type="button"
            onClick={() => setIsAddingRab(!isAddingRab)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-xs transition cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Pos RAB</span>
          </button>
        )}
      </div>

      {/* Form Input Tambah Pos RAB Baru */}
      {isAddingRab && !isGuest && (
        <form onSubmit={handleAddRab} className="p-4 rounded-2xl border border-red-200 bg-red-50/50 space-y-3 animate-in fade-in-50">
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-xs text-red-900">Input Pos Anggaran Baru</span>
            <button 
              type="button" 
              onClick={() => setIsAddingRab(false)}
              className="text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">Nama Pos Anggaran *</label>
              <input
                type="text"
                required
                placeholder="Contoh: Konsumsi Snack & Makan"
                value={newRab.pos}
                onChange={(e) => setNewRab({ ...newRab, pos: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">Rincian Kebutuhan</label>
              <input
                type="text"
                placeholder="Contoh: 50 box @ Rp 20.000"
                value={newRab.desc}
                onChange={(e) => setNewRab({ ...newRab, desc: e.target.value })}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-700 block mb-1">Jumlah Biaya (Rp) *</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs pointer-events-none">
                  Rp
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  placeholder="0"
                  value={newRab.subtotal ? Number(newRab.subtotal.replace(/\D/g, '')).toLocaleString('id-ID') : ''}
                  onChange={(e) => setNewRab({ ...newRab, subtotal: e.target.value.replace(/\D/g, '') })}
                  className="w-full bg-white border border-slate-200 rounded-xl pl-8 pr-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                />
              </div>
            </div>
          </div>

          {/* Input Tambahan: Link Toko Online / E-Commerce (Opsional) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-red-600" />
                <span>Link Toko Online / E-Commerce Barang</span>
              </label>
              <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                Opsional
              </span>
            </div>
            <input
              type="url"
              placeholder="Contoh: https://tokopedia.com/... atau https://shopee.co.id/... (Boleh dikosongkan)"
              value={newRab.link}
              onChange={(e) => setNewRab({ ...newRab, link: e.target.value })}
              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
            <p className="text-[10px] text-slate-500 mt-1">
              Tautan produk online memudahkan tim pengawas DPM memverifikasi estimasi harga barang di RAB. Form tetap dapat disimpan meski kolom ini kosong.
            </p>
          </div>

          {/* Input Tambahan 2: Placeholder Unggah Bukti Pembayaran / Nota (Opsional) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                <Receipt className="w-3.5 h-3.5 text-emerald-600" />
                <span>Unggah Bukti Pembayaran / Nota / Kuitansi</span>
              </label>
              <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">
                Opsional
              </span>
            </div>

            <input 
              type="file" 
              ref={rabReceiptInputRef} 
              onChange={handleRabReceiptChange} 
              accept="image/*,.pdf" 
              className="hidden" 
            />

            {!newRab.receiptPhoto ? (
              <div 
                onClick={() => rabReceiptInputRef.current?.click()}
                className="border-2 border-dashed border-slate-200 hover:border-emerald-400 bg-white hover:bg-emerald-50/20 rounded-xl p-3 text-center cursor-pointer transition flex items-center justify-center gap-3 group shadow-2xs"
              >
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 group-hover:scale-105 transition">
                  <UploadCloud className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <span className="text-xs font-bold text-slate-700 block group-hover:text-emerald-700 transition">
                    Pilih file foto nota / kuitansi / struk belanja
                  </span>
                  <span className="text-[10px] text-slate-400 block">
                    Format JPG, PNG, atau PDF (Maks. 5 MB) • Boleh dikosongkan jika belum ada nota
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-2.5 bg-white border border-emerald-200 rounded-xl flex items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  {newRab.receiptPhoto.startsWith('data:image') ? (
                    <img 
                      src={newRab.receiptPhoto} 
                      alt="Thumbnail Nota" 
                      className="w-9 h-9 rounded-lg object-cover border border-slate-200 shrink-0" 
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0 border border-emerald-200">
                      <Receipt className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <span className="font-bold text-xs text-slate-900 truncate block">
                      {newRab.receiptName || 'Bukti Pembayaran Terlampir'}
                    </span>
                    <span className="text-[10px] text-emerald-600 font-semibold block">
                      {newRab.receiptSize ? `${newRab.receiptSize} • Siap disimpan` : 'Siap disimpan'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => rabReceiptInputRef.current?.click()}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[11px] transition cursor-pointer"
                  >
                    Ganti
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveRabReceipt}
                    className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                    title="Hapus nota ini"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsAddingRab(false)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-100 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-xs cursor-pointer"
            >
              Simpan Pos RAB
            </button>
          </div>
        </form>
      )}

      {/* Tabel Rincian Pos Pengeluaran RAB */}
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="px-3.5 py-2.5 bg-slate-50/80 border-b border-slate-200/80 flex items-center justify-between">
          <h5 className="font-bold text-xs text-slate-900">Rincian Pos RAB</h5>
          <span className="text-[10px] font-bold text-slate-500 tabular-nums">{rabItems.length} pos</span>
        </div>
        <div className="divide-y divide-slate-100">
          {rabItems.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              Belum ada rincian pos anggaran.
            </div>
          ) : rabItems.map((item, idx) => (
            <div key={`rab-item-${idx}`} className="p-3 flex items-center justify-between gap-3 text-xs hover:bg-slate-50/50 group">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-slate-900">{item.pos}</span>
                  {item.link && (
                    <a
                      href={item.link.startsWith('http') ? item.link : `https://${item.link}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 border border-red-200/80 px-2 py-0.5 rounded-md transition shadow-2xs"
                      title="Buka link toko online barang ini di tab baru"
                    >
                      <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                      <span className="truncate max-w-[180px] sm:max-w-xs">Lihat Toko Online</span>
                    </a>
                  )}
                  {item.receiptPhoto && (
                    <button
                      type="button"
                      onClick={() => setPreviewRabReceipt({
                        photo: item.receiptPhoto,
                        name: item.receiptName || `Nota - ${item.pos}`,
                        pos: item.pos,
                        subtotal: item.subtotal
                      })}
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 hover:text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 px-2 py-0.5 rounded-md transition shadow-2xs cursor-pointer"
                      title="Lihat foto bukti pembayaran / nota belanja"
                    >
                      <Receipt className="w-2.5 h-2.5 shrink-0" />
                      <span>Lihat Bukti Nota</span>
                    </button>
                  )}
                </div>
                <p className="text-[10px] text-slate-500 mt-0.5">{item.desc}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="font-black text-slate-900 text-xs">
                  {formatRupiah(item.subtotal)}
                </span>
                {!isGuest && (
                  <button
                    type="button"
                    onClick={() => handleDeleteRab(idx)}
                    className="p-1 rounded-lg text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                    title="Hapus pos RAB ini"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
        <div className="p-3 bg-slate-50/80 border-t border-slate-200 flex items-center justify-between font-black text-xs text-slate-900">
          <span>TOTAL ESTIMASI RAB</span>
          <span className="text-sm text-red-700 font-black">{formatRupiah(totalRabCurrent)}</span>
        </div>
      </div>
    </div>
  );
}
