import React, { useState, useEffect } from 'react';
import { useStore } from '@/store/useStore';
import { useShallow } from 'zustand/react/shallow';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import DropdownSelect from '@/components/ui/dropdown-select';
import DatePickerDropdown from '@/components/ui/date-picker-dropdown';
import { 
  UploadCloud, 
  FileText, 
  CheckCircle2, 
  AlertTriangle, 
  AlertCircle,
  X, 
  FileCheck2,
  Files,
  Loader2
} from 'lucide-react';
import { formatDateIndo } from '@/utils/formatters';
import { storageService } from '@/services/storageService';

export default function UploadBerkasModal({ isOpen, onClose, defaultOrmawaId = 'bem' }) {
  const { ormawas, prokers, uploadProposal, uploadLPJ, uploadOtherDoc, addProker, currentUser } = useStore(useShallow(state => ({ ormawas: state.ormawas, prokers: state.prokers, uploadProposal: state.uploadProposal, uploadLPJ: state.uploadLPJ, uploadOtherDoc: state.uploadOtherDoc, addProker: state.addProker, currentUser: state.currentUser })));

  const [ormawaId, setOrmawaId] = useState(defaultOrmawaId);
  const [docCategory, setDocCategory] = useState('proposal'); // 'proposal' | 'lpj' | 'other'
  const [targetMode, setTargetMode] = useState('existing'); // 'existing' | 'new'
  const [selectedProkerId, setSelectedProkerId] = useState('');
  
  // State untuk pembuatan proker baru langsung dari form upload berkas
  const [newTitle, setNewTitle] = useState('');
  const [newDivisi, setNewDivisi] = useState('');
  const [newDate, setNewDate] = useState('');

  // File upload state
  const [rawFile, setRawFile] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [notes, setNotes] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Batas maksimal file proposal dan LPJ: 8 MB
  const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024;

  const validateAndSetFile = (file) => {
    if (!file) return false;
    if (file.size > MAX_FILE_SIZE_BYTES) {
      const mb = (file.size / (1024 * 1024)).toFixed(1);
      setFileError(`Ukuran berkas (${mb} MB) melebihi batas maksimal 8 MB. Harap kompres dokumen PDF Anda (misal via iLovePDF atau Smallpdf) sebelum diunggah demi efisiensi kuota penyimpanan bersama.`);
      setRawFile(null);
      setSelectedFile(null);
      return false;
    }
    setFileError('');
    setRawFile(file);
    setSelectedFile({
      name: file.name,
      size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`
    });
    return true;
  };

  // Proker yang sesuai dengan ormawa yang dipilih
  const availableProkers = prokers.filter(p => p.ormawaId === ormawaId);

  useEffect(() => {
    if (isOpen) {
      setOrmawaId(defaultOrmawaId || 'bem');
      setRawFile(null);
      setSelectedFile(null);
      setFileError('');
      setNotes('');
      setNewTitle('');
      setNewDivisi('');
      setNewDate('');
      setIsUploading(false);
    }
  }, [isOpen, defaultOrmawaId]);

  useEffect(() => {
    const matching = prokers.filter(p => p.ormawaId === ormawaId);
    if (matching.length > 0) {
      setSelectedProkerId(matching[0].id);
      setTargetMode('existing');
    } else {
      setSelectedProkerId('');
      setTargetMode('new');
    }
  }, [ormawaId, prokers]);

  if (!isOpen || currentUser?.role === 'guest') return null;

  const currentProker = availableProkers.find(p => p.id === selectedProkerId);

  // Cek SLA Warning (ideal H-2 s.d. H-1 bulan, paling lambat H-5 untuk Proposal)
  const checkEventDate = targetMode === 'existing' ? currentProker?.startDate : newDate;
  let isDadakan = false;
  let daysDiff = null;
  if (checkEventDate && docCategory === 'proposal') {
    const today = new Date();
    const eventObj = new Date(checkEventDate);
    daysDiff = Math.ceil((eventObj.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    isDadakan = daysDiff < 5;
  }

  const handleFileDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (fileError) return;
    if (isUploading) return;

    setIsUploading(true);

    let filePayload = selectedFile || {
      name: docCategory === 'proposal'
        ? `${targetMode === 'existing' ? currentProker?.title : newTitle}_Proposal.pdf`
        : docCategory === 'lpj'
        ? `${targetMode === 'existing' ? currentProker?.title : newTitle}_LPJ.pdf`
        : `${targetMode === 'existing' ? currentProker?.title : newTitle}_Dokumen_Lainnya.pdf`,
      size: '2.4 MB'
    };

    // Unggah berkas fisik nyata ke Supabase Storage jika ada file yang dipilih
    if (rawFile) {
      const bucket = docCategory === 'proposal' ? 'proposals' : (docCategory === 'lpj' ? 'lpj-documents' : 'templates');
      const folder = `${ormawaId}/2025-2026`;
      const uploadRes = await storageService.uploadFile(rawFile, bucket, folder);
      
      if (uploadRes.success) {
        filePayload = {
          name: uploadRes.fileName,
          size: uploadRes.fileSize,
          fileUrl: uploadRes.publicUrl,
          filePath: uploadRes.filePath
        };
      } else {
        console.warn('[UploadBerkasModal] Upload Supabase Storage fallback:', uploadRes.message);
      }
    }

    if (targetMode === 'existing' && selectedProkerId) {
      if (docCategory === 'proposal') {
        uploadProposal(selectedProkerId, filePayload);
      } else if (docCategory === 'lpj') {
        uploadLPJ(selectedProkerId, filePayload);
      } else if (docCategory === 'other') {
        uploadOtherDoc(selectedProkerId, filePayload, notes || 'Dokumen Lainnya');
      }
    } else {
      // Daftarkan kegiatan baru bersama berkas yang diunggah
      const eventDate = newDate || new Date(Date.now() + 20 * 24 * 3600 * 1000).toISOString().split('T')[0];
      const todayStr = new Date().toISOString().split('T')[0];
      addProker({
        ormawaId,
        title: newTitle || (docCategory === 'other' ? 'Dokumen Administrasi Ormawa' : 'Kegiatan Ormawa Baru'),
        divisi: newDivisi || 'BPH',
        startDate: eventDate,
        endDate: eventDate,
        proposal: docCategory === 'proposal' ? {
          fileName: filePayload.name,
          fileSize: filePayload.size,
          fileUrl: filePayload.fileUrl,
          filePath: filePayload.filePath
        } : null,
        lpj: docCategory === 'lpj' ? {
          fileName: filePayload.name,
          fileSize: filePayload.size,
          fileUrl: filePayload.fileUrl,
          filePath: filePayload.filePath
        } : null,
        otherDocs: docCategory === 'other' ? [{
          id: `doc-${Date.now()}`,
          fileName: filePayload.name,
          fileSize: filePayload.size,
          fileUrl: filePayload.fileUrl,
          filePath: filePayload.filePath,
          uploadDate: todayStr,
          title: notes || filePayload.name || 'Dokumen Lainnya',
          reviewStatus: 'verified',
          notes: []
        }] : []
      });
    }

    setIsUploading(false);
    onClose();
  };

  const currentOrmawaObj = ormawas.find(o => o.id === ormawaId);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="w-[95vw] sm:max-w-xl p-0 overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-2xl max-h-[92dvh] flex flex-col">
        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          {/* Header Sticky */}
          <DialogHeader className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 bg-white shrink-0 space-y-1">
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="bg-red-50 text-red-700 border-red-200 text-[10px] font-bold">
                DPM FASILKOM UMB
              </Badge>
              <span className="text-xs text-slate-500 font-medium">Transparansi Berkas</span>
            </div>
            <DialogTitle className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
              Form Upload Berkas Ormawa
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-600">
              Unggah dokumen proposal kegiatan, laporan pertanggungjawaban (LPJ), atau dokumen administrasi lainnya untuk ditinjau oleh DPM.
            </DialogDescription>
          </DialogHeader>

          {/* Body Scrollable */}
          <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-4 space-y-4 text-xs">
          {/* 1. Pemilihan Ormawa Pengunggah */}
          {currentUser?.ormawaId === 'dpm' ? (
            <div>
              <label className="font-bold text-slate-700 block mb-1.5">
                Ormawa Penyelenggara:
              </label>
              <div className="grid grid-cols-4 gap-2">
                {ormawas.map((o) => {
                  const isSelected = ormawaId === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setOrmawaId(o.id)}
                      className={`p-2 sm:p-2.5 rounded-xl border flex flex-col items-center text-center gap-1 transition cursor-pointer ${
                        isSelected
                          ? 'border-red-600 bg-red-50/80 text-red-900 font-bold shadow-2xs ring-1 ring-red-300'
                          : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="w-6 h-6 rounded-lg bg-white p-0.5 border border-slate-100 flex items-center justify-center">
                        <img src={o.logo} alt={o.name} className="w-full h-full object-contain" />
                      </div>
                      <span className="text-[11px] font-bold">{o.shortName}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="p-2.5 sm:p-3 rounded-xl border border-slate-200/90 bg-slate-50/70 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-white border border-slate-200 p-0.5 shadow-2xs flex items-center justify-center">
                  <img src={currentOrmawaObj?.logo} alt="" className="w-full h-full object-contain" />
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Ormawa Pengunggah</span>
                  <span className="text-xs font-bold text-slate-900">{currentOrmawaObj?.name}</span>
                </div>
              </div>
              <Badge variant="outline" className="text-[10px] font-bold bg-white text-red-700 border-red-200">
                Resmi
              </Badge>
            </div>
          )}

          {/* 2. Jenis Dokumen */}
          <div>
            <label className="font-bold text-slate-700 block mb-1.5">
              2. Kategori Dokumen:
            </label>
            <div className="flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
              <button
                type="button"
                onClick={() => setDocCategory('proposal')}
                className={`flex-1 min-w-[140px] shrink-0 p-2.5 rounded-2xl border text-left transition cursor-pointer flex items-center gap-2 ${
                  docCategory === 'proposal'
                    ? 'border-red-600 bg-red-50/70 text-red-900 ring-2 ring-red-200'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                  docCategory === 'proposal' ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}>
                  <FileText className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-[11px] sm:text-xs whitespace-nowrap truncate">Proposal & RAB</div>
                  <div className="text-[9px] sm:text-[10px] text-slate-500 whitespace-nowrap truncate">Ideal: H-2 s.d. H-1 bln (maks. H-5)</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setDocCategory('lpj')}
                className={`flex-1 min-w-[140px] shrink-0 p-2.5 rounded-2xl border text-left transition cursor-pointer flex items-center gap-2 ${
                  docCategory === 'lpj'
                    ? 'border-red-600 bg-red-50/70 text-red-900 ring-2 ring-red-200'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                  docCategory === 'lpj' ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}>
                  <FileCheck2 className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-[11px] sm:text-xs whitespace-nowrap truncate">LPJ & Kwitansi</div>
                  <div className="text-[9px] sm:text-[10px] text-slate-500 whitespace-nowrap truncate">Tenggat: ≤ 1 bln (H+14/21)</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setDocCategory('other')}
                className={`flex-1 min-w-[140px] shrink-0 p-2.5 rounded-2xl border text-left transition cursor-pointer flex items-center gap-2 ${
                  docCategory === 'other'
                    ? 'border-red-600 bg-red-50/70 text-red-900 ring-2 ring-red-200'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
                  docCategory === 'other' ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-600'
                }`}>
                  <Files className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-[11px] sm:text-xs whitespace-nowrap truncate">Dokumen Lainnya</div>
                  <div className="text-[9px] sm:text-[10px] text-slate-500 whitespace-nowrap truncate">Surat & Lampiran</div>
                </div>
              </button>
            </div>
          </div>

          {/* 3. Target Program Kerja */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-bold text-slate-700">
                3. Program Kerja Terkait:
              </label>
              {availableProkers.length > 0 && (
                <button
                  type="button"
                  onClick={() => setTargetMode(targetMode === 'existing' ? 'new' : 'existing')}
                  className="text-[11px] text-red-600 hover:text-red-700 font-bold hover:underline"
                >
                  {targetMode === 'existing' ? '+ Daftarkan Kegiatan Baru' : '← Pilih Proker Terdaftar'}
                </button>
              )}
            </div>

            {targetMode === 'existing' && availableProkers.length > 0 ? (
              <DropdownSelect
                value={selectedProkerId}
                onChange={(val) => setSelectedProkerId(val)}
                options={availableProkers.map(p => ({
                  value: p.id,
                  label: `${p.title} (Pelaksanaan: ${formatDateIndo(p.startDate)})`
                }))}
                triggerClassName="py-2.5 px-3 font-semibold text-xs"
              />
            ) : (
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5">
                <div className="text-[11px] text-slate-600">
                  {availableProkers.length === 0 
                    ? `Belum ada proker terdaftar untuk ${ormawas.find(o => o.id === ormawaId)?.shortName}. Berkas akan didaftarkan sebagai kegiatan baru.`
                    : 'Masukkan detail kegiatan baru untuk berkas ini:'}
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    {docCategory === 'other' ? 'Nama Berkas / Perihal:' : 'Judul Kegiatan / Proker:'} <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder=""
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Divisi:
                    </label>
                    <input
                      type="text"
                      value={newDivisi}
                      onChange={(e) => setNewDivisi(e.target.value)}
                      placeholder=""
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                  <div>
                    <label className="font-bold text-slate-700 block mb-1">
                      Tanggal Pelaksanaan:
                    </label>
                    <DatePickerDropdown
                      value={newDate}
                      onChange={(val) => setNewDate(val)}
                      placeholder=""
                      buttonClassName="py-2 px-3 text-xs"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* SLA Indicator Preview */}
          {docCategory === 'proposal' && checkEventDate && (
            <div className={`p-3 rounded-2xl border flex items-start gap-2.5 ${
              isDadakan 
                ? 'bg-rose-50 border-rose-200 text-rose-800' 
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}>
              {isDadakan ? (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              )}
              <div className="text-[11px] leading-relaxed">
                <span className="font-bold block">
                  {isDadakan ? 'Peringatan SLA: Pengajuan < H-5' : 'Kepatuhan SLA: Pengajuan Memenuhi Batas (≥ H-5)'}
                </span>
                {isDadakan ? (
                  <span>Pengajuan {Math.abs(daysDiff)} hari sebelum acara. Akan diberi label <strong>Terlambat (&lt; H-5)</strong> dalam rekap audit DPM.</span>
                ) : (
                  <span>Tenggat waktu pengajuan proposal terpenuhi sesuai SOP Pengawasan DPM Fasilkom.</span>
                )}
              </div>
            </div>
          )}

          {/* 4. Dropzone File Upload */}
          <div>
            <label className="font-bold text-slate-700 block mb-1.5">
              4. Dokumen Berkas (PDF, DOCX, XLSX):
            </label>
            <div
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleFileDrop}
              className={`border-2 border-dashed rounded-2xl p-4 text-center transition ${
                isDragging 
                  ? 'border-red-500 bg-red-50/60' 
                  : selectedFile 
                  ? 'border-emerald-300 bg-emerald-50/40' 
                  : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50'
              }`}
            >
              {selectedFile ? (
                <div className="flex items-center justify-between p-2 bg-white rounded-xl border border-emerald-200 shadow-2xs">
                  <div className="flex items-center gap-2.5 truncate">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="text-left truncate">
                      <p className="font-bold text-slate-900 text-xs truncate">{selectedFile.name}</p>
                      <p className="text-[10px] text-slate-500">{selectedFile.size}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedFile(null)}
                    className="p-1 text-slate-400 hover:text-rose-600 rounded-lg transition"
                    title="Hapus File"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div>
                  <UploadCloud className="w-8 h-8 text-red-600 mx-auto mb-1.5" />
                  <p className="font-bold text-slate-800 text-xs">
                    Tarik dan lepaskan file berkas ke sini
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Mendukung format PDF atau Word <span className="font-bold text-slate-700">(Maks. 8 MB per berkas)</span>
                  </p>
                  <label className="mt-2.5 inline-block px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold rounded-xl text-xs cursor-pointer shadow-2xs transition">
                    <span>Pilih Berkas dari Perangkat</span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={handleFileInput}
                      className="hidden"
                    />
                  </label>
                </div>
              )}
            </div>

            {/* Notifikasi Batas Ukuran Berkas 8 MB */}
            {fileError && (
              <div className="mt-2.5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5 animate-in fade-in duration-150">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div className="flex-1 font-medium leading-relaxed">{fileError}</div>
              </div>
            )}
          </div>

          {/* 5. Catatan Tambahan (Opsional) */}
          <div>
            <label className="font-bold text-slate-700 block mb-1">
              5. Catatan / Keterangan Pengantar (Opsional):
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder=""
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>

          </div>

          {/* Sticky Modal Footer */}
          <div className="p-3 sm:px-6 sm:py-3.5 border-t border-slate-100 bg-slate-50/80 sm:bg-white shrink-0 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-2.5">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="rounded-xl h-10 w-full sm:w-auto font-bold text-xs cursor-pointer"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={isUploading || !!fileError}
              className="bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white rounded-xl h-10 w-full sm:w-auto text-xs font-bold shadow-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Mengunggah ke Cloud Storage...</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-4 h-4" />
                  <span>Upload Berkas Sekarang</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
