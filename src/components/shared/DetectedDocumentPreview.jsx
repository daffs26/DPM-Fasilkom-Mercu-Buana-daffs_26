import React, { useState } from 'react';
import {
  CheckCircle2,
  AlertTriangle,
  Clock,
  Wallet,
  Users,
  Trash2,
  ChevronDown,
  ChevronUp,
  FileSearch,
} from 'lucide-react';
import { formatRupiah } from '@/utils/formatters';

/**
 * Panel pratinjau hasil auto-detect Proposal / LPJ (Rundown, RAB, Validasi Silang, opsional Kepanitiaan).
 * Pengurus dapat memeriksa, mengedit, atau menghapus baris sebelum menyimpan.
 */
export default function DetectedDocumentPreview({
  detected,
  onUpdateRundown,
  onUpdatePengeluaran,
  onUpdatePanitia,
  includePanitia = true,
  onToggleIncludePanitia,
  comparisonBudget = null,
}) {
  const [activeTab, setActiveTab] = useState('rab'); // 'rab' | 'rundown' | 'panitia'
  const [expanded, setExpanded] = useState(true);

  if (!detected) return null;

  const {
    docType,
    isScanned,
    unsupportedFormat,
    rundown = [],
    pengeluaran = [],
    pemasukan = [],
    kepanitiaan = [],
    validation = { status: 'none', checks: [] },
    warnings = [],
  } = detected;

  const sumPengeluaran = pengeluaran.reduce((acc, item) => acc + (Number(item.subtotal) || 0), 0);
  const diffFromProposal =
    comparisonBudget !== null && comparisonBudget > 0 ? sumPengeluaran - comparisonBudget : null;

  if (isScanned || unsupportedFormat) {
    return (
      <div className="mt-2.5 p-3 rounded-xl border border-amber-200 bg-amber-50/70 text-amber-900 text-xs flex items-start gap-2.5">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold">Auto-detect dilewati</p>
          {warnings.map((w, i) => (
            <p key={i} className="text-[11px] text-amber-800">
              {w}
            </p>
          ))}
        </div>
      </div>
    );
  }

  const hasAnyData = rundown.length > 0 || pengeluaran.length > 0 || kepanitiaan.length > 0;
  if (!hasAnyData) {
    return (
      <div className="mt-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-600 text-xs flex items-start gap-2">
        <FileSearch className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
        <span>
          Tabel <strong>Susunan Acara</strong> atau <strong>Anggaran Biaya</strong> tidak ditemukan di dokumen ini. Anda tetap dapat mengisi manual di tab detail proker.
        </span>
      </div>
    );
  }

  const docBadgeLabel =
    docType === 'lpj' ? 'LPJ Terdeteksi' : docType === 'proposal' ? 'Proposal Terdeteksi' : 'Dokumen Terdeteksi';

  const handleRemoveRundown = (idx) => {
    onUpdateRundown?.(rundown.filter((_, i) => i !== idx));
  };

  const handleChangeRundownField = (idx, field, value) => {
    const next = [...rundown];
    next[idx] = { ...next[idx], [field]: value };
    onUpdateRundown?.(next);
  };

  const handleRemovePengeluaran = (idx) => {
    onUpdatePengeluaran?.(pengeluaran.filter((_, i) => i !== idx));
  };

  const handleChangePengeluaranField = (idx, field, value) => {
    const next = [...pengeluaran];
    next[idx] = {
      ...next[idx],
      [field]: field === 'subtotal' ? Number(String(value).replace(/\D/g, '')) || 0 : value,
    };
    onUpdatePengeluaran?.(next);
  };

  return (
    <div className="mt-3 rounded-2xl border border-slate-200 bg-white overflow-hidden">
      {/* Header Summary */}
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-3.5 py-2.5 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between gap-2 text-left cursor-pointer hover:bg-slate-100/70 transition"
      >
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-900 text-white">
            {docBadgeLabel}
          </span>
          <span className="text-[11px] font-bold text-slate-700 tabular-nums">
            {pengeluaran.length} Pos RAB • {rundown.length} Sesi Rundown
            {kepanitiaan.length > 0 ? ` • ${kepanitiaan.length} Panitia` : ''}
          </span>
          {detected.quality?.readyWithoutManualCheck ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="w-3 h-3" />
              Siap Simpan
            </span>
          ) : validation.status === 'match' ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="w-3 h-3" />
              Total Cocok
            </span>
          ) : null}
          {validation.status === 'mismatch' && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
              <AlertTriangle className="w-3 h-3" />
              Ada Selisih
            </span>
          )}
        </div>
        {expanded ? (
          <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
        )}
      </button>

      {expanded && (
        <div className="p-3.5 space-y-3">
          {/* Metadata Auto-Fill Summary (Publikasi & Dokumentasi tetap manual) */}
          {detected.metadata && (() => {
            const tags = [
              detected.metadata.title ? 'Nama Kegiatan' : '',
              detected.metadata.startDate ? 'Jadwal' : '',
              detected.metadata.location ? 'Lokasi' : '',
              detected.metadata.pic ? 'PIC' : '',
              detected.metadata.targetPeserta
                ? `Target (${detected.metadata.targetPeserta} org)`
                : detected.metadata.targetAudience
                  ? 'Target Peserta'
                  : '',
              detected.metadata.description ? 'Latar Belakang' : '',
              detected.metadata.tujuan?.length > 0 ? `Tujuan (${detected.metadata.tujuan.length})` : '',
            ].filter(Boolean);
            if (tags.length === 0) return null;
            return (
              <div className="px-3 py-2 rounded-xl border border-slate-200/80 bg-slate-50/70 text-[11px] flex items-center flex-wrap gap-1.5">
                <span className="font-bold text-slate-600 mr-1">Terisi otomatis:</span>
                {tags.map((t) => (
                  <span
                    key={t}
                    className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 font-semibold text-[10px]"
                  >
                    {t}
                  </span>
                ))}
              </div>
            );
          })()}

          {/* Cross-Validation Banner */}
          {validation.checks.length > 0 && (
            <div className="space-y-1.5">
              {validation.checks.map((c, idx) => (
                <div
                  key={idx}
                  className={`px-3 py-1.5 rounded-xl border text-[11px] flex items-center justify-between gap-2 ${
                    c.ok
                      ? 'bg-emerald-50/70 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50/70 border-rose-200 text-rose-800'
                  }`}
                >
                  <span className="font-medium truncate">{c.label}</span>
                  <span className="font-bold tabular-nums shrink-0">
                    {c.ok ? `Cocok (${formatRupiah(c.actual)})` : `Selisih ${formatRupiah(Math.abs(c.diff))}`}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Diff vs Proposal Budget (khusus mode LPJ) */}
          {diffFromProposal !== null && (
            <div className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-[11px] flex items-center justify-between gap-2 flex-wrap">
              <span className="text-slate-600">
                RAB Proposal: <strong className="text-slate-900 tabular-nums">{formatRupiah(comparisonBudget)}</strong>
              </span>
              <span className="text-slate-600">
                Realisasi LPJ: <strong className="text-slate-900 tabular-nums">{formatRupiah(sumPengeluaran)}</strong>
              </span>
              <span
                className={`font-bold tabular-nums ${
                  diffFromProposal > 0 ? 'text-rose-700' : diffFromProposal < 0 ? 'text-emerald-700' : 'text-slate-700'
                }`}
              >
                {diffFromProposal === 0
                  ? 'Pas (Rp 0)'
                  : diffFromProposal > 0
                    ? `Defisit +${formatRupiah(diffFromProposal)}`
                    : `Sisa ${formatRupiah(Math.abs(diffFromProposal))}`}
              </span>
            </div>
          )}

          {/* Tabs */}
          <div className="inline-flex p-0.5 bg-slate-100 rounded-lg border border-slate-200/70 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setActiveTab('rab')}
              className={`px-3 py-1 rounded-md inline-flex items-center gap-1.5 cursor-pointer transition ${
                activeTab === 'rab' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>RAB ({pengeluaran.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('rundown')}
              className={`px-3 py-1 rounded-md inline-flex items-center gap-1.5 cursor-pointer transition ${
                activeTab === 'rundown' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Rundown ({rundown.length})</span>
            </button>
            {kepanitiaan.length > 0 && onToggleIncludePanitia && (
              <button
                type="button"
                onClick={() => setActiveTab('panitia')}
                className={`px-3 py-1 rounded-md inline-flex items-center gap-1.5 cursor-pointer transition ${
                  activeTab === 'panitia' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Panitia ({kepanitiaan.length})</span>
              </button>
            )}
          </div>

          {/* Tab Content: RAB */}
          {activeTab === 'rab' && (
            <div className="space-y-2">
              {pengeluaran.length === 0 ? (
                <p className="text-[11px] text-slate-500 py-2">
                  Tidak ada baris pos pengeluaran yang terdeteksi.
                </p>
              ) : (
                <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                  {pengeluaran.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                      <input
                        type="text"
                        value={item.pos}
                        onChange={(e) => handleChangePengeluaranField(idx, 'pos', e.target.value)}
                        className="col-span-6 sm:col-span-7 h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-900 focus:bg-white focus:outline-none focus:border-slate-900"
                        placeholder="Nama pos"
                      />
                      <input
                        type="text"
                        value={item.subtotal ? Number(item.subtotal).toLocaleString('id-ID') : ''}
                        onChange={(e) => handleChangePengeluaranField(idx, 'subtotal', e.target.value)}
                        className="col-span-5 sm:col-span-4 h-8 px-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-900 font-semibold text-right tabular-nums focus:bg-white focus:outline-none focus:border-slate-900"
                        placeholder="Nominal"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemovePengeluaran(idx)}
                        className="col-span-1 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        aria-label={`Hapus pos ${idx + 1}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-slate-500">
                  {pemasukan.length > 0 ? `${pemasukan.length} sumber pemasukan terdeteksi` : 'Total Pengeluaran'}
                </span>
                <span className="font-black text-slate-900 tabular-nums">
                  {formatRupiah(sumPengeluaran)}
                </span>
              </div>
            </div>
          )}

          {/* Tab Content: Rundown */}
          {activeTab === 'rundown' && (
            <div className="space-y-2">
              {rundown.length === 0 ? (
                <p className="text-[11px] text-slate-500 py-2">
                  Tidak ada baris jadwal/rundown yang terdeteksi.
                </p>
              ) : (
                <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                  {rundown.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                      <span className="col-span-2 text-[10px] font-bold text-slate-600 bg-slate-100 rounded-md px-1.5 py-1.5 text-center tabular-nums truncate">
                        H{item.day}
                      </span>
                      <input
                        type="text"
                        value={item.time}
                        onChange={(e) => handleChangeRundownField(idx, 'time', e.target.value)}
                        className="col-span-3 h-8 px-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-800 tabular-nums focus:bg-white focus:outline-none focus:border-slate-900"
                      />
                      <input
                        type="text"
                        value={item.session}
                        onChange={(e) => handleChangeRundownField(idx, 'session', e.target.value)}
                        className="col-span-6 h-8 px-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-900 focus:bg-white focus:outline-none focus:border-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveRundown(idx)}
                        className="col-span-1 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        aria-label={`Hapus sesi ${idx + 1}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Tab Content: Kepanitiaan */}
          {activeTab === 'panitia' && kepanitiaan.length > 0 && (
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includePanitia}
                  onChange={(e) => onToggleIncludePanitia?.(e.target.checked)}
                  className="rounded border-slate-300"
                />
                <span>Ikut masukkan daftar panitia yang terdeteksi saat menyimpan</span>
              </label>
              <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                {kepanitiaan.map((p, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                    <input
                      type="text"
                      value={p.role}
                      disabled={!onUpdatePanitia}
                      onChange={(e) => {
                        const next = [...kepanitiaan];
                        next[idx] = { ...next[idx], role: e.target.value };
                        onUpdatePanitia?.(next);
                      }}
                      placeholder="Jabatan"
                      className="col-span-5 h-8 px-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-800 focus:bg-white focus:outline-none focus:border-slate-900 disabled:text-slate-600"
                    />
                    <input
                      type="text"
                      value={p.name}
                      disabled={!onUpdatePanitia}
                      onChange={(e) => {
                        const next = [...kepanitiaan];
                        next[idx] = { ...next[idx], name: e.target.value };
                        onUpdatePanitia?.(next);
                      }}
                      placeholder="Nama lengkap"
                      className="col-span-6 h-8 px-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-900 focus:bg-white focus:outline-none focus:border-slate-900 disabled:text-slate-700"
                    />
                    {onUpdatePanitia && (
                      <button
                        type="button"
                        onClick={() => onUpdatePanitia(kepanitiaan.filter((_, i) => i !== idx))}
                        className="col-span-1 h-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        aria-label={`Hapus panitia ${idx + 1}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
