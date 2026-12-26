import React, { useState, useRef, useEffect } from 'react';
import { 
  Camera, 
  Video, 
  Plus, 
  X, 
  Trash2, 
  Eye, 
  Play, 
  UploadCloud, 
  Link as LinkIcon, 
  ExternalLink,
  Film,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FolderOpen
} from 'lucide-react';
import {
  driveStorageService,
  DPM_DRIVE_ROOT_URL,
  MAX_DRIVE_IMAGE_BYTES,
  MAX_DRIVE_VIDEO_BYTES,
  getGoogleDriveImageUrl,
  getGoogleDrivePreviewUrl,
} from '@/services/driveStorageService';
import { useStore } from '@/store/useStore';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription, 
  DialogFooter 
} from '@/components/ui/dialog';

const MAX_PHOTOS_PER_PROKER = 5;
const MAX_VIDEOS_PER_PROKER = 5;

// Helper mengekstrak embed URL YouTube
function getYouTubeEmbedUrl(url) {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|shorts\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = String(url).match(regExp);
  return (match && match[2].length === 11) ? `https://www.youtube.com/embed/${match[2]}?autoplay=1` : null;
}

// Helper mengekstrak thumbnail YouTube
function getYouTubeThumbnail(url) {
  if (!url) return null;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|shorts\/|watch\?v=|&v=)([^#&?]*).*/;
  const match = String(url).match(regExp);
  return (match && match[2].length === 11) ? `https://img.youtube.com/vi/${match[2]}/hqdefault.jpg` : null;
}

// Helper mengekstrak Google Drive preview link
function getGoogleDriveEmbedUrl(url) {
  return getGoogleDrivePreviewUrl(url);
}

export default function DetailDokumentasiTab({
  proker: _proker,
  mediaItems = [],
  onAddMedia,
  onDeleteMedia,
  onUpdateMediaBatch
}) {
  const currentUser = useStore(state => state.currentUser);
  const isGuest = !currentUser || currentUser?.role === 'guest' || currentUser?.role === 'civitas';

  // State untuk form tambah media
  const [isAddingMedia, setIsAddingMedia] = useState(false);
  const [mediaType, setMediaType] = useState('image'); // 'image' | 'video'
  const [sourceType, setSourceType] = useState('upload'); // 'upload' | 'url'
  const [mediaTitle, setMediaTitle] = useState('');
  const [mediaCaption, setMediaCaption] = useState('');
  const [mediaCategory, setMediaCategory] = useState('Acara Utama');
  const [mediaUrlInput, setMediaUrlInput] = useState('');
  const [selectedFiles, setSelectedFiles] = useState([]); // [{ id, file, dataUrl, name, sizeStr }]
  const [isDragging, setIsDragging] = useState(false);
  const [isUploadingDrive, setIsUploadingDrive] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState('');
  const [formError, setFormError] = useState('');

  // State kirim media yang sudah ada ke Google Drive (per folder proker)
  const [isSyncingExisting, setIsSyncingExisting] = useState(false);
  const [syncingItemId, setSyncingItemId] = useState(null);
  const [syncProgressText, setSyncProgressText] = useState('');
  const [syncFeedback, setSyncFeedback] = useState(null); // { type: 'success' | 'error' | 'info', message, folderUrl? }

  // Filter gallery
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'image' | 'video'

  // Modal Lightbox Preview
  const [previewMediaItem, setPreviewMediaItem] = useState(null);

  const fileInputRef = useRef(null);
  const formRef = useRef(null);

  useEffect(() => {
    if (isAddingMedia) {
      requestAnimationFrame(() => {
        formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }, [isAddingMedia]);

  const photoCount = mediaItems.filter(m => m.type === 'image').length;
  const videoCount = mediaItems.filter(m => m.type === 'video').length;
  const isPhotoLimitReached = photoCount >= MAX_PHOTOS_PER_PROKER;
  const isVideoLimitReached = videoCount >= MAX_VIDEOS_PER_PROKER;
  const isCurrentLimitReached = mediaType === 'image' ? isPhotoLimitReached : isVideoLimitReached;
  const isAllLimitReached = isPhotoLimitReached && isVideoLimitReached;

  const filteredMedia = mediaItems.filter(item => {
    if (typeFilter === 'image') return item.type === 'image';
    if (typeFilter === 'video') return item.type === 'video';
    return true;
  });

  const maxCountForType = mediaType === 'image' ? MAX_PHOTOS_PER_PROKER : MAX_VIDEOS_PER_PROKER;
  const currentCountForType = mediaType === 'image' ? photoCount : videoCount;
  const remainingSlots = Math.max(0, maxCountForType - currentCountForType);

  const unsyncedLocalMedia = mediaItems.filter(
    (m) => m.storage !== 'google_drive' && typeof m.url === 'string' && m.url.startsWith('data:')
  );
  const prokerDriveFolderUrl =
    mediaItems.find((m) => m.driveFolderUrl)?.driveFolderUrl || DPM_DRIVE_ROOT_URL;

  // Kirim 1 atau semua media lokal yang sudah ada ke folder nama proker di Google Drive
  const handleSendExistingToDrive = async (targetItems) => {
    const queue = Array.isArray(targetItems) ? targetItems : [targetItems];
    const sendable = queue.filter(
      (m) => m && m.storage !== 'google_drive' && typeof m.url === 'string' && m.url.startsWith('data:')
    );
    if (sendable.length === 0 || isSyncingExisting) return;

    setSyncFeedback(null);

    if (!driveStorageService.isConfigured) {
      setSyncFeedback({
        type: 'info',
        message: `Endpoint kirim otomatis Google Drive belum dihubungkan. Deploy skrip Apps Script (folder otomatis "${_proker?.title || 'Nama Proker'}"), lalu atur VITE_GOOGLE_DRIVE_UPLOAD_URL di Vercel.`,
        folderUrl: DPM_DRIVE_ROOT_URL,
      });
      return;
    }

    setIsSyncingExisting(true);
    if (sendable.length === 1) setSyncingItemId(sendable[0].id);

    const patchesById = {};
    const errors = [];
    let lastFolderUrl = prokerDriveFolderUrl;
    let lastFolderName = _proker?.title || 'Dokumentasi';

    for (let i = 0; i < sendable.length; i++) {
      const item = sendable[i];
      setSyncProgressText(sendable.length > 1 ? `Mengirim ${i + 1}/${sendable.length}...` : 'Mengirim...');
      const res = await driveStorageService.uploadDataUrl({
        dataUrl: item.url,
        fileName: item.fileName || `${item.title || 'media'}.${item.type === 'video' ? 'mp4' : 'jpg'}`,
        type: item.type || 'image',
        prokerTitle: _proker?.title || '',
      });
      if (!res.success) {
        errors.push(`${item.title || item.fileName || 'Media'}: ${res.error || 'gagal'}`);
        continue;
      }
      if (res.folderUrl) lastFolderUrl = res.folderUrl;
      if (res.folderName) lastFolderName = res.folderName;
      patchesById[item.id] = {
        url: res.url,
        storage: 'google_drive',
        driveFileId: res.fileId,
        driveFolder: res.folderName,
        driveFolderUrl: res.folderUrl,
        viewUrl: res.viewUrl,
        previewUrl: res.previewUrl,
      };
    }

    const sentCount = Object.keys(patchesById).length;
    if (sentCount > 0 && onUpdateMediaBatch) {
      onUpdateMediaBatch(patchesById);
    }

    setIsSyncingExisting(false);
    setSyncingItemId(null);
    setSyncProgressText('');

    if (errors.length > 0 && sentCount === 0) {
      setSyncFeedback({
        type: 'error',
        message: `Gagal mengirim ke Drive: ${errors.join(' · ')}`,
      });
    } else if (errors.length > 0) {
      setSyncFeedback({
        type: 'info',
        message: `${sentCount} media terkirim ke folder "${lastFolderName}", ${errors.length} gagal (${errors[0]}).`,
        folderUrl: lastFolderUrl,
      });
    } else {
      setSyncFeedback({
        type: 'success',
        message: `${sentCount} media berhasil dikirim ke folder Drive "${lastFolderName}".`,
        folderUrl: lastFolderUrl,
      });
    }
  };

  const readFileAsDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => resolve(event.target.result);
      reader.onerror = () => reject(new Error(`Gagal membaca ${file.name}`));
      reader.readAsDataURL(file);
    });

  // Tambah banyak file sekaligus ke antrean (dengan validasi tipe, ukuran, dan sisa kuota)
  const addFilesToQueue = async (fileList) => {
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;
    setFormError('');

    if (remainingSlots <= 0) {
      setFormError(`Batas tercapai: maksimal ${maxCountForType} ${mediaType === 'image' ? 'foto' : 'video'} per program kerja.`);
      return;
    }

    const availableInQueue = Math.max(0, remainingSlots - selectedFiles.length);
    if (availableInQueue <= 0) {
      setFormError(`Antrean sudah memenuhi sisa kuota (${remainingSlots} ${mediaType === 'image' ? 'foto' : 'video'}).`);
      return;
    }

    const maxImageSize = driveStorageService.isConfigured ? MAX_DRIVE_IMAGE_BYTES : 5 * 1024 * 1024;
    const maxVideoSize = driveStorageService.isConfigured ? MAX_DRIVE_VIDEO_BYTES : 25 * 1024 * 1024;
    const rejected = [];
    const valid = [];

    for (const file of incoming) {
      if (mediaType === 'image' && !file.type.startsWith('image/')) {
        rejected.push(`${file.name} (bukan foto)`);
        continue;
      }
      if (mediaType === 'video' && !file.type.startsWith('video/')) {
        rejected.push(`${file.name} (bukan video)`);
        continue;
      }
      if (mediaType === 'image' && file.size > maxImageSize) {
        rejected.push(`${file.name} (> ${driveStorageService.isConfigured ? '10 MB' : '5 MB'})`);
        continue;
      }
      if (mediaType === 'video' && file.size > maxVideoSize) {
        rejected.push(`${file.name} (> ${driveStorageService.isConfigured ? '30 MB' : '25 MB'})`);
        continue;
      }
      valid.push(file);
    }

    const trimmed = valid.slice(0, availableInQueue);
    if (valid.length > availableInQueue) {
      rejected.push(`${valid.length - availableInQueue} file dilewati (melebihi sisa kuota ${remainingSlots})`);
    }

    try {
      const prepared = await Promise.all(
        trimmed.map(async (file, i) => {
          const dataUrl = await readFileAsDataUrl(file);
          const sizeInKb = Math.round(file.size / 1024);
          const sizeStr = sizeInKb > 1024 ? `${(sizeInKb / 1024).toFixed(1)} MB` : `${sizeInKb} KB`;
          return {
            id: `queued-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
            file,
            dataUrl,
            name: file.name,
            sizeStr,
          };
        })
      );
      if (prepared.length > 0) {
        setSelectedFiles((prev) => [...prev, ...prepared]);
      }
    } catch (err) {
      rejected.push(err?.message || 'Gagal membaca salah satu berkas.');
    }

    if (rejected.length > 0) {
      setFormError(`Sebagian file tidak dimasukkan: ${rejected.join(', ')}`);
    }
  };

  // Handler upload multi-berkas lokal
  const handleFileChange = async (e) => {
    await addFilesToQueue(e.target.files);
    e.target.value = '';
  };

  const handleRemoveQueuedFile = (id) => {
    setSelectedFiles((prev) => prev.filter((item) => item.id !== id));
    setFormError('');
  };

  const handleResetForm = () => {
    setMediaTitle('');
    setMediaCaption('');
    setMediaCategory('Acara Utama');
    setMediaUrlInput('');
    setSelectedFiles([]);
    setIsDragging(false);
    setIsUploadingDrive(false);
    setUploadProgressText('');
    setFormError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    setIsAddingMedia(false);
  };

  const handleSubmitMedia = async (e) => {
    e.preventDefault();
    if (isUploadingDrive) return;
    setFormError('');

    if (isCurrentLimitReached) {
      setFormError(`Batas tercapai: maksimal ${maxCountForType} ${mediaType === 'image' ? 'foto' : 'video'} per program kerja. Hapus salah satu terlebih dahulu.`);
      return;
    }

    const today = new Date();
    const formattedDate = today.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });

    const newEntries = [];

    if (sourceType === 'upload') {
      if (selectedFiles.length === 0) {
        setFormError(`Pilih minimal 1 ${mediaType === 'image' ? 'foto' : 'video'} untuk diunggah.`);
        return;
      }

      const toUpload = selectedFiles.slice(0, remainingSlots);
      setIsUploadingDrive(true);
      const errors = [];

      for (let idx = 0; idx < toUpload.length; idx++) {
        const entry = toUpload[idx];
        let finalUrl = entry.dataUrl;
        let driveMeta = {};

        if (driveStorageService.isConfigured) {
          setUploadProgressText(`Mengunggah ${idx + 1}/${toUpload.length}...`);
          const uploadRes = await driveStorageService.uploadFile({
            file: entry.file,
            type: mediaType,
            prokerTitle: _proker?.title || '',
          });
          if (!uploadRes.success) {
            errors.push(`${entry.name}: ${uploadRes.error || 'gagal'}`);
            continue;
          }
          finalUrl = uploadRes.url;
          driveMeta = {
            storage: 'google_drive',
            driveFileId: uploadRes.fileId,
            driveFolder: uploadRes.folderName,
            driveFolderUrl: uploadRes.folderUrl,
            viewUrl: uploadRes.viewUrl,
            previewUrl: uploadRes.previewUrl,
          };
        }

        const cleanTitle =
          entry.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim() ||
          `${mediaType === 'video' ? 'Video' : 'Foto'} Dokumentasi`;

        newEntries.push({
          id: `media-${Date.now()}-${idx}`,
          type: mediaType,
          sourceType: 'upload',
          url: finalUrl,
          title: cleanTitle,
          caption: '',
          category: mediaCategory,
          fileName: entry.name,
          fileSize: entry.sizeStr,
          uploadedAt: formattedDate,
          uploader: currentUser?.name || 'Panitia',
          ...driveMeta,
        });
      }

      setIsUploadingDrive(false);
      setUploadProgressText('');

      if (newEntries.length > 0) {
        onAddMedia(newEntries);
      }

      if (errors.length > 0) {
        setFormError(`Sebagian file gagal diunggah: ${errors.join(' · ')}`);
        if (newEntries.length > 0) {
          setSelectedFiles((prev) => prev.filter((p) => errors.some((er) => er.startsWith(`${p.name}:`))));
        }
        return;
      }

      handleResetForm();
      return;
    }

    // Mode Link URL (mendukung banyak link, 1 link per baris)
    const rawLinks = mediaUrlInput
      .split(/\r?\n+/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (rawLinks.length === 0) {
      setFormError('Masukkan minimal 1 tautan URL media.');
      return;
    }

    const trimmedLinks = rawLinks.slice(0, remainingSlots);
    trimmedLinks.forEach((rawUrl, idx) => {
      const driveImage = mediaType === 'image' ? getGoogleDriveImageUrl(rawUrl) : null;
      const driveMeta =
        driveImage || getGoogleDriveEmbedUrl(rawUrl)
          ? {
              storage: 'google_drive',
              viewUrl: rawUrl,
              previewUrl: getGoogleDriveEmbedUrl(rawUrl),
            }
          : {};

      newEntries.push({
        id: `media-${Date.now()}-${idx}`,
        type: mediaType,
        sourceType: 'url',
        url: driveImage || rawUrl,
        title: `${mediaType === 'video' ? 'Video' : 'Foto'} Dokumentasi`,
        caption: '',
        category: mediaCategory,
        fileName: null,
        fileSize: null,
        uploadedAt: formattedDate,
        uploader: currentUser?.name || 'Panitia',
        ...driveMeta,
      });
    });

    onAddMedia(newEntries);
    handleResetForm();
  };

  return (
    <div className="space-y-4">
      {/* Header Bar (hirarki tenang: 1 CTA utama, aksi sekunder outline) */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-baseline gap-1.5">
          <h4 className="font-bold text-sm text-slate-900 tracking-tight">Dokumentasi</h4>
          <span className="text-xs font-medium text-slate-400 tabular-nums">{mediaItems.length}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {!isGuest && unsyncedLocalMedia.length > 0 && (
            <button
              type="button"
              disabled={isSyncingExisting}
              onClick={() => handleSendExistingToDrive(unsyncedLocalMedia)}
              title={`Kirim ${unsyncedLocalMedia.length} media ke folder Drive "${_proker?.title || 'Proker'}" (otomatis buat folder jika belum ada)`}
              className="min-h-[36px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 disabled:opacity-50 text-slate-700 hover:text-slate-900 font-semibold text-xs transition cursor-pointer disabled:cursor-not-allowed whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/15"
            >
              {isSyncingExisting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-500" />
              ) : (
                <UploadCloud className="w-3.5 h-3.5 text-slate-500" />
              )}
              <span>
                {isSyncingExisting
                  ? syncProgressText || 'Mengirim...'
                  : `Kirim ke Drive (${unsyncedLocalMedia.length})`}
              </span>
            </button>
          )}
          {!isGuest && (
            <a
              href={prokerDriveFolderUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[36px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-700 font-semibold text-xs transition whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900/15"
              title="Buka Folder Google Drive DPM FASILKOM (5 TB)"
            >
              <FolderOpen className="w-3.5 h-3.5 text-slate-500" />
              <span>Drive</span>
            </a>
          )}
          {!isGuest && (
            <button
              type="button"
              disabled={!isAddingMedia && isAllLimitReached}
              onClick={() => {
                setIsAddingMedia(!isAddingMedia);
                setFormError('');
              }}
              title={isAllLimitReached ? `Maksimal ${MAX_PHOTOS_PER_PROKER} foto dan ${MAX_VIDEOS_PER_PROKER} video tercapai` : undefined}
              className="min-h-[36px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:bg-slate-200 disabled:text-slate-500 text-white font-semibold text-xs transition cursor-pointer disabled:cursor-not-allowed whitespace-nowrap active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500/30"
            >
              {isAddingMedia ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{isAddingMedia ? 'Tutup' : 'Tambah Media'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Status Kirim ke Drive */}
      {syncFeedback && (
        <div
          role="status"
          className={`px-3.5 py-2.5 rounded-xl border text-xs flex items-start justify-between gap-2.5 ${
            syncFeedback.type === 'success'
              ? 'bg-emerald-50/70 border-emerald-200/80 text-emerald-900'
              : syncFeedback.type === 'error'
                ? 'bg-rose-50/70 border-rose-200/80 text-rose-800'
                : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}
        >
          <div className="flex items-start gap-2 min-w-0">
            {syncFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            )}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <p className="font-medium leading-snug">{syncFeedback.message}</p>
              {syncFeedback.folderUrl && (
                <a
                  href={syncFeedback.folderUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-slate-900 underline underline-offset-2 whitespace-nowrap"
                >
                  <span>Buka Folder</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSyncFeedback(null)}
            className="p-0.5 rounded-md text-slate-400 hover:text-slate-700 cursor-pointer shrink-0 transition"
            aria-label="Tutup notifikasi"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Form Tambah Media Baru (minimalis & tenang) */}
      {isAddingMedia && !isGuest && (
        <form
          ref={formRef}
          onSubmit={handleSubmitMedia}
          className="scroll-mt-2 p-4 sm:p-5 rounded-2xl border border-slate-200 bg-white space-y-4 shadow-2xs animate-in fade-in-50"
        >
          {/* Header ringkas */}
          <div className="flex items-center justify-between gap-2">
            <h5 className="font-bold text-sm text-slate-900 tracking-tight">Tambah Media</h5>
            <button
              type="button"
              onClick={() => setIsAddingMedia(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
              aria-label="Tutup form dokumentasi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 1 baris kontrol terpadu: Format (Foto/Video) + Sumber (Upload/Link) */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200/70">
              <button
                type="button"
                onClick={() => {
                  setMediaType('image');
                  setSelectedFiles([]);
                  setFormError('');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  mediaType === 'image'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Foto ({photoCount}/{MAX_PHOTOS_PER_PROKER})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMediaType('video');
                  setSelectedFiles([]);
                  setFormError('');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  mediaType === 'video'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Video className="w-3.5 h-3.5" />
                <span>Video ({videoCount}/{MAX_VIDEOS_PER_PROKER})</span>
              </button>
            </div>

            <div className="inline-flex rounded-xl bg-slate-100 p-0.5 border border-slate-200/70">
              <button
                type="button"
                onClick={() => {
                  setSourceType('upload');
                  setFormError('');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  sourceType === 'upload'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <UploadCloud className="w-3.5 h-3.5" />
                <span>Upload</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setSourceType('url');
                  setFormError('');
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  sourceType === 'url'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <LinkIcon className="w-3.5 h-3.5" />
                <span>Link URL</span>
              </button>
            </div>
          </div>

          {/* Dropzone Upload Bersih / Input Link URL */}
          {isCurrentLimitReached ? (
            <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/70 text-amber-900 text-xs font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Batas maksimal <strong>{mediaType === 'image' ? `${MAX_PHOTOS_PER_PROKER} foto` : `${MAX_VIDEOS_PER_PROKER} video`}</strong> untuk proker ini sudah tercapai. Hapus salah satu untuk mengganti.
              </span>
            </div>
          ) : sourceType === 'upload' ? (
            <div className="space-y-2.5">
              <label
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={async (e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  await addFilesToQueue(e.dataTransfer.files);
                }}
                className={`group flex flex-col items-center justify-center gap-1.5 px-4 py-5 rounded-xl border border-dashed transition cursor-pointer text-center ${
                  isDragging
                    ? 'border-slate-900 bg-slate-100'
                    : 'border-slate-300 bg-slate-50/60 hover:bg-slate-50 hover:border-slate-400'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept={mediaType === 'image' ? 'image/*' : 'video/mp4,video/webm,video/quicktime'}
                  onChange={handleFileChange}
                  className="hidden"
                />
                <UploadCloud className="w-5 h-5 text-slate-400 group-hover:text-slate-600 transition" />
                <span className="text-xs font-semibold text-slate-700">
                  {remainingSlots === 1
                    ? `Pilih atau seret 1 ${mediaType === 'image' ? 'foto' : 'video'}`
                    : `Pilih atau seret 1 hingga ${remainingSlots} ${mediaType === 'image' ? 'foto' : 'video'}`}
                </span>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {mediaType === 'image'
                    ? `JPG, PNG, WebP · maks. ${driveStorageService.isConfigured ? '10 MB' : '5 MB'}/file`
                    : `MP4, WebM, MOV · maks. ${driveStorageService.isConfigured ? '30 MB' : '25 MB'}/file`}
                  {' · '}minimal 1 file, sisa kuota {remainingSlots}
                </span>
              </label>

              {/* Antrean file yang sudah dipilih (bisa hapus satu-satu) */}
              {selectedFiles.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-700 tabular-nums">
                      {selectedFiles.length} {mediaType === 'image' ? 'foto' : 'video'} siap diunggah
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedFiles([])}
                      className="text-slate-500 hover:text-rose-600 font-semibold cursor-pointer"
                    >
                      Hapus semua
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
                    {selectedFiles.map((item) => (
                      <div
                        key={item.id}
                        className="relative group rounded-xl border border-slate-200 bg-slate-50 overflow-hidden"
                      >
                        <div className="aspect-square bg-slate-900/5 flex items-center justify-center overflow-hidden">
                          {mediaType === 'image' ? (
                            <img
                              src={item.dataUrl}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Film className="w-6 h-6 text-slate-500" />
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveQueuedFile(item.id)}
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-slate-900/80 hover:bg-rose-600 text-white flex items-center justify-center cursor-pointer transition"
                          aria-label={`Hapus ${item.name}`}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                        <div className="px-1.5 py-1 bg-white border-t border-slate-100">
                          <p className="text-[10px] font-medium text-slate-700 truncate" title={item.name}>
                            {item.name}
                          </p>
                          <p className="text-[9px] text-slate-400 tabular-nums">{item.sizeStr}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <p className="text-[11px] text-slate-500 flex items-center justify-between gap-2 flex-wrap px-0.5">
                {driveStorageService.isConfigured ? (
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    Tersimpan otomatis di Drive · Folder {mediaType === 'image' ? 'Foto' : 'Video'}
                  </span>
                ) : (
                  <span>
                    Untuk arsip Drive 5 TB, unggah ke{' '}
                    <a
                      href={DPM_DRIVE_ROOT_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-slate-800 underline underline-offset-2"
                    >
                      Folder Drive
                    </a>{' '}
                    lalu tempel tautan di tab Link URL.
                  </span>
                )}
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold text-slate-600">
                {mediaType === 'video' ? 'Tautan Video (1 link per baris)' : 'Tautan Gambar / Drive (1 link per baris)'}
              </label>
              <textarea
                rows={3}
                value={mediaUrlInput}
                onChange={(e) => setMediaUrlInput(e.target.value)}
                placeholder={`Tempel hingga ${remainingSlots} tautan (1 link per baris)`}
                className="w-full bg-slate-50/70 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition resize-none"
              />
            </div>
          )}

          {/* Error Inline */}
          {formError && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Footer Aksi Tenang */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={isUploadingDrive}
              onClick={handleResetForm}
              className="min-h-[38px] px-4 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-semibold text-xs transition cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isUploadingDrive || isCurrentLimitReached}
              className="min-h-[38px] px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:text-slate-600 text-white font-semibold text-xs transition cursor-pointer disabled:cursor-not-allowed inline-flex items-center gap-1.5"
            >
              {isUploadingDrive && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>
                {isUploadingDrive
                  ? uploadProgressText || 'Mengunggah...'
                  : sourceType === 'upload' && selectedFiles.length > 0
                    ? driveStorageService.isConfigured
                      ? `Unggah ${selectedFiles.length} ${mediaType === 'image' ? 'Foto' : 'Video'} ke Drive`
                      : `Simpan (${selectedFiles.length} ${mediaType === 'image' ? 'Foto' : 'Video'})`
                    : 'Simpan'}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* Filter Tabs & Stats Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
        <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setTypeFilter('all')}
            className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer active:scale-95 ${
              typeFilter === 'all'
                ? 'bg-white text-slate-900 shadow-2xs font-extrabold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="tracking-tight">Semua Media</span>
            <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded-full font-mono bg-slate-200 text-slate-700 font-bold tabular-nums">
              {mediaItems.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTypeFilter('image')}
            className={`min-h-[36px] flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer active:scale-95 ${
              typeFilter === 'image'
                ? 'bg-white text-slate-900 shadow-2xs font-extrabold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span className="tracking-tight">Foto</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full font-mono bg-slate-200 text-slate-700 font-bold tabular-nums">
              {photoCount}/{MAX_PHOTOS_PER_PROKER}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTypeFilter('video')}
            className={`min-h-[36px] flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer active:scale-95 ${
              typeFilter === 'video'
                ? 'bg-white text-slate-900 shadow-2xs font-extrabold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            <span className="tracking-tight">Video</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full font-mono bg-slate-200 text-slate-700 font-bold tabular-nums">
              {videoCount}/{MAX_VIDEOS_PER_PROKER}
            </span>
          </button>
        </div>

        <span className="text-[11px] text-slate-400 font-medium tabular-nums">
          {filteredMedia.length} dari {mediaItems.length} media
        </span>
      </div>

      {/* Media Grid / Empty State */}
      {filteredMedia.length === 0 ? (
        <div className="p-8 sm:p-12 text-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 space-y-3">
          <div className="w-11 h-11 rounded-2xl bg-white border border-slate-200/90 text-slate-400 flex items-center justify-center mx-auto">
            <Camera className="w-5 h-5 stroke-[1.75]" />
          </div>
          <div className="max-w-sm mx-auto space-y-1">
            <h5 className="font-semibold text-xs text-slate-800 tracking-tight">
              Belum ada dokumentasi {typeFilter === 'image' ? 'foto' : typeFilter === 'video' ? 'video' : ''}
            </h5>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              {isGuest
                ? 'Belum ada foto atau video dokumentasi yang dipublikasikan untuk kegiatan ini.'
                : 'Tambahkan foto atau video kegiatan (minimal 1 file, maks. 5 foto & 5 video).'}
            </p>
          </div>
          {!isGuest && (
            <button
              type="button"
              onClick={() => setIsAddingMedia(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[38px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition cursor-pointer mt-1 active:scale-[0.98]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Media</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {filteredMedia.map((item) => {
            const isVideo = item.type === 'video';
            const ytThumb = isVideo ? getYouTubeThumbnail(item.url) : null;
            const isDriveSynced = item.storage === 'google_drive';
            const isLocalUnsynced = !isDriveSynced && typeof item.url === 'string' && item.url.startsWith('data:');

            return (
              <article
                key={item.id}
                className="group bg-white rounded-2xl border border-slate-200/80 hover:border-slate-300 hover:shadow-xs transition-all duration-200 overflow-hidden flex flex-col"
              >
                {/* Media Thumbnail (bersih, minim badge) */}
                <div
                  onClick={() => setPreviewMediaItem(item)}
                  className="relative aspect-[16/10] bg-slate-100 cursor-pointer overflow-hidden flex items-center justify-center"
                >
                  {isVideo ? (
                    ytThumb ? (
                      <img
                        src={ytThumb}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-slate-900 text-slate-500">
                        <Film className="w-8 h-8 opacity-60" />
                      </div>
                    )
                  ) : (
                    <img
                      src={item.url}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  )}

                  {/* Play Overlay Icon for Video */}
                  {isVideo && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-950/25 group-hover:bg-slate-950/35 transition">
                      <div className="w-10 h-10 rounded-full bg-white/95 text-slate-900 flex items-center justify-center shadow-md group-hover:scale-105 transition">
                        <Play className="w-4 h-4 fill-slate-900 ml-0.5" />
                      </div>
                    </div>
                  )}

                  {/* Subtle Status Badge (Top Left: hanya Video atau status Drive) */}
                  {(isVideo || isDriveSynced) && (
                    <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                      {isVideo && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-950/70 text-white backdrop-blur-xs inline-flex items-center gap-1">
                          <Video className="w-3 h-3" />
                          <span>Video</span>
                        </span>
                      )}
                      {isDriveSynced && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/90 text-emerald-700 backdrop-blur-xs inline-flex items-center gap-1 shadow-2xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          <span>Drive</span>
                        </span>
                      )}
                    </div>
                  )}

                  {/* Quick Actions (muncul rapi saat hover di desktop) */}
                  {!isGuest && (
                    <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 opacity-95 md:opacity-0 md:group-hover:opacity-100 md:focus-within:opacity-100 transition-opacity duration-150">
                      {isLocalUnsynced && (
                        <button
                          type="button"
                          disabled={isSyncingExisting}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSendExistingToDrive([item]);
                          }}
                          className="w-7 h-7 rounded-lg bg-slate-950/65 hover:bg-slate-950 disabled:opacity-50 text-white backdrop-blur-xs flex items-center justify-center transition cursor-pointer"
                          title={`Kirim ke folder Drive "${_proker?.title || 'Proker'}"`}
                          aria-label={`Kirim ${item.title} ke Drive`}
                        >
                          {syncingItemId === item.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <UploadCloud className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteMedia(item.id);
                        }}
                        className="w-7 h-7 rounded-lg bg-slate-950/65 hover:bg-rose-600 text-white backdrop-blur-xs flex items-center justify-center transition cursor-pointer"
                        title="Hapus media ini"
                        aria-label={`Hapus ${item.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Minimal Card Footer (tanpa chip kategori & tanpa teks berlebih) */}
                <div className="px-3 py-2.5 space-y-1.5 flex-1 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <h5
                      className="font-semibold text-xs text-slate-900 truncate min-w-0"
                      title={item.title}
                    >
                      {item.title}
                    </h5>
                    <span className="text-[10.5px] text-slate-400 tabular-nums whitespace-nowrap shrink-0">
                      {item.uploadedAt}
                    </span>
                  </div>

                  <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[10.5px] text-slate-500 truncate min-w-0">
                      {item.uploader || 'Panitia'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewMediaItem(item)}
                      className="text-[11px] font-semibold text-slate-700 hover:text-slate-950 inline-flex items-center gap-1 cursor-pointer transition whitespace-nowrap shrink-0"
                    >
                      <span>{isVideo ? 'Putar' : 'Lihat'}</span>
                      <Eye className="w-3 h-3 shrink-0 text-slate-400" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Lightbox Preview Media */}
      {previewMediaItem && (
        <Dialog open={!!previewMediaItem} onOpenChange={(open) => !open && setPreviewMediaItem(null)}>
          <DialogContent className="w-[95vw] sm:max-w-3xl p-4 sm:p-6 rounded-3xl border border-slate-200 shadow-2xl max-h-[92vh] flex flex-col">
            <DialogHeader className="pb-3 border-b border-slate-100 flex flex-row items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    previewMediaItem.type === 'video' ? 'bg-rose-100 text-rose-700' : 'bg-red-100 text-red-700'
                  }`}>
                    {previewMediaItem.type === 'video' ? 'Video Dokumentasi' : 'Foto Dokumentasi'}
                  </span>
                  <span className="text-[11px] text-slate-500 font-medium">
                    {previewMediaItem.category} • {previewMediaItem.uploadedAt}
                  </span>
                </div>
                <DialogTitle className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
                  {previewMediaItem.title}
                </DialogTitle>
                {previewMediaItem.caption && (
                  <DialogDescription className="text-xs text-slate-600 mt-1 line-clamp-2">
                    {previewMediaItem.caption}
                  </DialogDescription>
                )}
              </div>
            </DialogHeader>

            <div className="py-4 flex-1 flex items-center justify-center overflow-hidden bg-slate-950 rounded-2xl min-h-[300px] max-h-[62vh]">
              {previewMediaItem.type === 'image' ? (
                <img
                  src={previewMediaItem.url}
                  alt={previewMediaItem.title}
                  className="max-h-[58vh] w-auto max-w-full object-contain rounded-lg shadow-lg"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  {getYouTubeEmbedUrl(previewMediaItem.url) ? (
                    <iframe
                      src={getYouTubeEmbedUrl(previewMediaItem.url)}
                      title={previewMediaItem.title}
                      className="w-full aspect-video max-h-[58vh] rounded-lg border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  ) : getGoogleDriveEmbedUrl(previewMediaItem.url) ? (
                    <iframe
                      src={getGoogleDriveEmbedUrl(previewMediaItem.url)}
                      title={previewMediaItem.title}
                      className="w-full aspect-video max-h-[58vh] rounded-lg border-0"
                      allowFullScreen
                    />
                  ) : (
                    <video
                      src={previewMediaItem.url}
                      controls
                      autoPlay
                      className="max-h-[58vh] w-full object-contain rounded-lg"
                    />
                  )}
                </div>
              )}
            </div>

            <DialogFooter className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-2">
              <span className="text-[11px] text-slate-400">
                Diunggah oleh: <strong className="text-slate-700">{previewMediaItem.uploader || 'Panitia'}</strong>
              </span>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                {previewMediaItem.sourceType === 'url' && (
                  <a
                    href={previewMediaItem.url}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-100 transition flex items-center gap-1.5"
                  >
                    <span>Buka Tautan Sumber</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewMediaItem(null)}
                  className="px-4 py-1.5 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
