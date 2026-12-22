import React, { useState, useRef, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from '@/components/ui/dialog';
import {
  FileSpreadsheet,
  Upload,
  ClipboardPaste,
  Link2,
  Download,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2
} from 'lucide-react';
import { formatRupiah } from '@/utils/formatters';
import {
  parseSpreadsheetText,
  downloadBendaharaCsvTemplate,
  validateSpreadsheetUrl,
  toGoogleSheetsCsvUrl
} from '@/utils/bendaharaSpreadsheet';
import DropdownSelect from '@/components/ui/dropdown-select';

export default function BendaharaSpreadsheetModal({
  isOpen,
  onClose,
  prokers = [],
  activeProkerId = '',
  currentUserName = 'Bendahara DPM',
  sheetUrl = '',
  onSaveSheetUrl,
  onImportTransactions
}) {
  const [tab, setTab] = useState('upload');
  const [targetProkerId, setTargetProkerId] = useState(activeProkerId || prokers[0]?.id || '');
  const [rawText, setRawText] = useState('');
  const [fileName, setFileName] = useState('');
  const [sheetInput, setSheetInput] = useState(sheetUrl || '');
  const [feedback, setFeedback] = useState(null);
  const [isFetchingSheet, setIsFetchingSheet] = useState(false);
  const fileRef = useRef(null);

  const effectiveTargetId = targetProkerId && prokers.some((p) => p.id === targetProkerId)
    ? targetProkerId
    : (activeProkerId || prokers[0]?.id || '');

  const prokerOptions = useMemo(() => {
    return prokers.map((p) => ({
      value: p.id,
      label: p.title,
      badge: p.isBphProker ? `${p.ormawaName || 'BPH'} • ${p.status}` : p.status
    }));
  }, [prokers]);

  const parsed = useMemo(() => {
    if (!rawText.trim()) return null;
    return parseSpreadsheetText(rawText, `${currentUserName} (Bendahara)`);
  }, [rawText, currentUserName]);

  const totals = useMemo(() => {
    if (!parsed?.rows?.length) return { masuk: 0, keluar: 0 };
    return parsed.rows.reduce(
      (acc, r) => {
        if (r.type === 'pemasukan') acc.masuk += r.nominal;
        else acc.keluar += r.nominal;
        return acc;
      },
      { masuk: 0, keluar: 0 }
    );
  }, [parsed]);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback(null);
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.csv') && !lower.endsWith('.tsv') && !lower.endsWith('.txt')) {
      setFeedback({
        type: 'error',
        text: 'Format yang didukung adalah .csv atau .tsv (dari Excel/Google Sheets: Save As CSV, atau gunakan tab Paste).'
      });
      e.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setFeedback({ type: 'error', text: 'Ukuran file maksimal 2 MB.' });
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setFileName(file.name);
      setRawText(String(reader.result || ''));
    };
    reader.onerror = () => {
      setFeedback({ type: 'error', text: 'Gagal membaca file. Silakan coba lagi.' });
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleImportSubmit = () => {
    if (!effectiveTargetId) {
      setFeedback({ type: 'error', text: 'Buat atau pilih program kerja terlebih dahulu sebelum mengimpor mutasi.' });
      return;
    }
    if (!parsed?.rows?.length) {
      setFeedback({ type: 'error', text: 'Belum ada baris transaksi valid untuk diimpor.' });
      return;
    }
    onImportTransactions(effectiveTargetId, parsed.rows);
    setRawText('');
    setFileName('');
    setFeedback(null);
    onClose();
  };

  const handleSaveLink = () => {
    const res = validateSpreadsheetUrl(sheetInput);
    if (!res.valid) {
      setFeedback({ type: 'error', text: res.message });
      return;
    }
    onSaveSheetUrl(res.url);
    setFeedback({
      type: 'success',
      text: res.isGoogleSheets
        ? 'Tautan Google Sheets tersimpan dan siap dibuka kapan saja.'
        : 'Tautan spreadsheet tersimpan.'
    });
  };

  const handlePullFromGoogleSheets = async () => {
    const csvUrl = toGoogleSheetsCsvUrl(sheetInput || sheetUrl);
    if (!csvUrl) {
      setFeedback({
        type: 'error',
        text: 'Masukkan tautan Google Sheets yang valid (https://docs.google.com/spreadsheets/d/...) terlebih dahulu.'
      });
      return;
    }
    setIsFetchingSheet(true);
    setFeedback(null);
    try {
      const response = await fetch(csvUrl);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const csvText = await response.text();
      if (csvText.trim().startsWith('<!DOCTYPE html') || csvText.trim().startsWith('<html')) {
        throw new Error('Sheet bersifat privat atau memerlukan login Google.');
      }
      setRawText(csvText);
      setFileName('Google_Sheets.csv');
      setTab('upload');
      setFeedback({
        type: 'success',
        text: 'Data berhasil ditarik dari Google Sheets. Periksa pratinjau di bawah lalu klik Impor Transaksi.'
      });
    } catch {
      setFeedback({
        type: 'error',
        text: 'Gagal menarik otomatis (sheet mungkin privat atau diblokir CORS). Atur akses "Siapa saja yang memiliki link dapat melihat", atau ekspor sebagai CSV lalu unggah di tab Upload.'
      });
    } finally {
      setIsFetchingSheet(false);
    }
  };

  const tabs = [
    { id: 'upload', label: 'Upload CSV', icon: Upload },
    { id: 'paste', label: 'Paste Excel', icon: ClipboardPaste },
    { id: 'sheets', label: 'Google Sheets', icon: Link2 }
  ];

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[95vw] sm:max-w-2xl p-0 overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-2xl max-h-[92dvh] flex flex-col">
        <DialogHeader className="px-4 sm:px-6 py-4 border-b border-slate-100 bg-white shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/70 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0 text-left">
              <DialogTitle className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                Integrasi Excel &amp; Google Sheets
              </DialogTitle>
              <DialogDescription className="text-[11px] text-slate-500 mt-0.5">
                Impor transaksi dari file CSV, salin-tempel langsung dari Excel/Sheets, atau hubungkan tautan Google Sheets.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4 text-xs">
          {/* Sub-tabs */}
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80">
            {tabs.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => { setTab(item.id); setFeedback(null); }}
                  className={`min-h-[38px] px-2 rounded-lg text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-2xs border border-slate-200/80'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>

          {feedback && (
            <div className={`p-3 rounded-xl border flex items-start gap-2 text-[11px] font-medium ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}>
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              )}
              <span className="leading-relaxed">{feedback.text}</span>
            </div>
          )}

          {/* Target Proker untuk Import */}
          {(tab === 'upload' || tab === 'paste') && (
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-slate-700 block">
                Simpan Transaksi ke Program Kerja
              </span>
              <DropdownSelect
                value={effectiveTargetId}
                onChange={setTargetProkerId}
                options={prokerOptions}
                placeholder={prokerOptions.length > 0 ? 'Pilih Program Kerja' : 'Belum ada program kerja'}
                triggerClassName="min-h-[40px] h-10 py-2 px-3 rounded-xl text-xs bg-slate-50 border-slate-200 w-full font-bold text-slate-800 hover:bg-white transition"
                contentClassName="w-[calc(100vw-3rem)] sm:w-[38rem] max-w-full z-[70] shadow-xl max-h-60"
              />
            </div>
          )}

          {/* TAB 1: UPLOAD CSV */}
          {tab === 'upload' && (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 text-center space-y-2.5">
                <Upload className="w-6 h-6 text-slate-400 mx-auto" />
                <div>
                  <p className="font-bold text-slate-800 text-xs">
                    {fileName ? `File terpilih: ${fileName}` : 'Pilih file CSV atau TSV dari Excel / Google Sheets'}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Kolom: Tanggal, Jenis (pemasukan/pengeluaran), Kategori, Keterangan, Nominal, No Kuitansi, Dicatat Oleh
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".csv,.tsv,.txt"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="min-h-[38px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer"
                  >
                    Pilih File
                  </button>
                  <button
                    type="button"
                    onClick={downloadBendaharaCsvTemplate}
                    className="min-h-[38px] px-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Unduh Template</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PASTE EXCEL / SHEETS */}
          {tab === 'paste' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="bendahara-paste-area" className="text-[11px] font-bold text-slate-700">
                  Tempel Baris dari Excel / Google Sheets (Ctrl+V)
                </label>
                <button
                  type="button"
                  onClick={downloadBendaharaCsvTemplate}
                  className="text-[11px] font-bold text-emerald-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  Template
                </button>
              </div>
              <textarea
                id="bendahara-paste-area"
                rows={5}
                value={rawText}
                onChange={(e) => { setRawText(e.target.value); setFileName(''); setFeedback(null); }}
                placeholder={'Tanggal\tJenis\tKategori\tKeterangan\tNominal\tNo Kuitansi\n2026-12-22\tpengeluaran\tKonsumsi\tSnack rapat pleno\t150000\tKW-001'}
                className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-[11px] font-mono text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
              />
            </div>
          )}

          {/* TAB 3: LINK GOOGLE SHEETS */}
          {tab === 'sheets' && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label htmlFor="bendahara-sheets-url" className="text-[11px] font-bold text-slate-700 block">
                  Tautan Google Sheets Buku Kas
                </label>
                <input
                  id="bendahara-sheets-url"
                  type="url"
                  value={sheetInput}
                  onChange={(e) => setSheetInput(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                />
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Tautan disimpan di perangkat ini sebagai pintasan resmi buku kas. Untuk fitur tarik otomatis, pastikan izin akses Google Sheets disetel ke <strong>Siapa saja yang memiliki link dapat melihat</strong>.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveLink}
                  className="min-h-[38px] px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Simpan Tautan</span>
                </button>

                <button
                  type="button"
                  onClick={handlePullFromGoogleSheets}
                  disabled={isFetchingSheet}
                  className="min-h-[38px] px-3.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 font-bold text-xs transition cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  {isFetchingSheet ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>{isFetchingSheet ? 'Menarik Data...' : 'Tarik Data Sheet'}</span>
                </button>

                {sheetUrl && (
                  <>
                    <a
                      href={sheetUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="min-h-[38px] px-3.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs inline-flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>Buka Sheet</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => { onSaveSheetUrl(''); setSheetInput(''); setFeedback({ type: 'success', text: 'Tautan Google Sheets dihapus.' }); }}
                      className="min-h-[38px] px-3 rounded-xl bg-white hover:bg-rose-50 border border-slate-200 text-rose-600 font-bold text-xs cursor-pointer inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* PRATINJAU HASIL PARSE */}
          {(tab === 'upload' || tab === 'paste') && parsed && (
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-bold text-slate-800">
                  Pratinjau: {parsed.rows.length} transaksi valid
                  {parsed.skipped > 0 ? ` (${parsed.skipped} dilewati)` : ''}
                </span>
                <span className="text-slate-500">
                  Pemisah: <strong>{parsed.delimiter}</strong>
                </span>
              </div>

              {parsed.rows.length > 0 && (
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-100">
                    <span className="text-emerald-700 block">Total Pemasukan</span>
                    <strong className="text-emerald-800 text-xs tabular-nums">{formatRupiah(totals.masuk)}</strong>
                  </div>
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-100">
                    <span className="text-rose-700 block">Total Pengeluaran</span>
                    <strong className="text-rose-800 text-xs tabular-nums">{formatRupiah(totals.keluar)}</strong>
                  </div>
                </div>
              )}

              {parsed.errors.length > 0 && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[10px] space-y-0.5">
                  {parsed.errors.map((err, idx) => (
                    <p key={idx}>{err}</p>
                  ))}
                  {parsed.totalErrors > parsed.errors.length && (
                    <p>...dan {parsed.totalErrors - parsed.errors.length} baris lain dilewati.</p>
                  )}
                </div>
              )}

              {parsed.rows.length > 0 && (
                <div className="max-h-44 overflow-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-50 text-slate-600 font-bold sticky top-0">
                      <tr>
                        <th className="p-2 whitespace-nowrap">Tanggal</th>
                        <th className="p-2 whitespace-nowrap">Jenis</th>
                        <th className="p-2">Keterangan</th>
                        <th className="p-2 text-right whitespace-nowrap">Nominal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {parsed.rows.slice(0, 20).map((r) => (
                        <tr key={r.id}>
                          <td className="p-2 whitespace-nowrap text-slate-500">{r.date}</td>
                          <td className="p-2 whitespace-nowrap">
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              r.type === 'pemasukan'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}>
                              {r.type === 'pemasukan' ? 'Masuk' : 'Keluar'}
                            </span>
                          </td>
                          <td className="p-2 text-slate-800 max-w-[180px] truncate">{r.description}</td>
                          <td className="p-2 text-right font-bold tabular-nums whitespace-nowrap">{formatRupiah(r.nominal)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Sticky */}
        <div className="px-4 sm:px-6 py-3 border-t border-slate-100 bg-white shrink-0 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs cursor-pointer"
          >
            Tutup
          </button>

          {(tab === 'upload' || tab === 'paste') && (
            <button
              type="button"
              onClick={handleImportSubmit}
              disabled={!parsed?.rows?.length || !effectiveTargetId}
              className="min-h-[38px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold text-xs cursor-pointer inline-flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Impor {parsed?.rows?.length ? `${parsed.rows.length} ` : ''}Transaksi</span>
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
