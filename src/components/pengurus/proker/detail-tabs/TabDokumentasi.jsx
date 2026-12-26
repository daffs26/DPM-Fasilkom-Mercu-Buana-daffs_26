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
  onDeleteMedia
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
  const [uploadedDataUrl, setUploadedDataUrl] = useState(null);
  const [rawFile, setRawFile] = useState(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadedFileSize, setUploadedFileSize] = useState('');
  const [isUploadingDrive, setIsUploadingDrive] = useState(false);
  const [formError, setFormError] = useState('');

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

  // Handler upload berkas lokal
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');

    if (mediaType === 'image' && isPhotoLimitReached) {
      setFormError(`Batas tercapai: maksimal ${MAX_PHOTOS_PER_PROKER} foto per program kerja.`);
      e.target.value = '';
      return;
    }

    if (mediaType === 'video' && isVideoLimitReached) {
      setFormError(`Batas tercapai: maksimal ${MAX_VIDEOS_PER_PROKER} video per program kerja.`);
      e.target.value = '';
      return;
    }

    const maxImageSize = driveStorageService.isConfigured ? MAX_DRIVE_IMAGE_BYTES : 5 * 1024 * 1024;
    const maxVideoSize = driveStorageService.isConfigured ? MAX_DRIVE_VIDEO_BYTES : 25 * 1024 * 1024;

    if (mediaType === 'image' && !file.type.startsWith('image/')) {
      setFormError('Format berkas tidak sesuai. Pilih file foto (JPG, PNG, WebP).');
      return;
    }

    if (mediaType === 'video' && !file.type.startsWith('video/')) {
      setFormError('Format berkas tidak sesuai. Pilih file video (MP4, WebM, MOV).');
      return;
    }

    if (mediaType === 'image' && file.size > maxImageSize) {
      setFormError(
        driveStorageService.isConfigured
          ? 'Ukuran foto terlalu besar. Maksimal 10 MB untuk upload langsung ke Google Drive.'
          : 'Ukuran foto terlalu besar. Maksimal 5 MB.'
      );
      return;
    }

    if (mediaType === 'video' && file.size > maxVideoSize) {
      setFormError(
        driveStorageService.isConfigured
          ? 'Ukuran video melebihi 30 MB. Upload langsung ke folder Google Drive lalu tempel tautannya di mode Link URL.'
          : 'Ukuran video terlalu besar untuk penyimpanan lokal. Maksimal 25 MB atau gunakan tautan URL video.'
      );
      return;
    }

    const sizeInKb = Math.round(file.size / 1024);
    const sizeStr = sizeInKb > 1024 ? `${(sizeInKb / 1024).toFixed(1)} MB` : `${sizeInKb} KB`;

    setRawFile(file);
    const reader = new FileReader();
    reader.onload = (event) => {
      setUploadedDataUrl(event.target.result);
      setUploadedFileName(file.name);
      setUploadedFileSize(sizeStr);
      if (!mediaTitle.trim()) {
        const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
        setMediaTitle(cleanName);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResetForm = () => {
    setMediaTitle('');
    setMediaCaption('');
    setMediaCategory('Acara Utama');
    setMediaUrlInput('');
    setUploadedDataUrl(null);
    setRawFile(null);
    setUploadedFileName('');
    setUploadedFileSize('');
    setIsUploadingDrive(false);
    setFormError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    setIsAddingMedia(false);
  };

  const handleSubmitMedia = async (e) => {
    e.preventDefault();
    if (isUploadingDrive) return;
    setFormError('');

    if (mediaType === 'image' && isPhotoLimitReached) {
      setFormError(`Batas tercapai: maksimal ${MAX_PHOTOS_PER_PROKER} foto per program kerja. Hapus salah satu foto terlebih dahulu.`);
      return;
    }
    if (mediaType === 'video' && isVideoLimitReached) {
      setFormError(`Batas tercapai: maksimal ${MAX_VIDEOS_PER_PROKER} video per program kerja. Hapus salah satu video terlebih dahulu.`);
      return;
    }

    const derivedTitle =
      mediaTitle.trim() ||
      (uploadedFileName
        ? uploadedFileName.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ').trim()
        : `${mediaType === 'video' ? 'Video' : 'Foto'} Dokumentasi`);

    let finalUrl = '';
    let driveMeta = {};

    if (sourceType === 'upload') {
      if (!rawFile && !uploadedDataUrl) {
        setFormError('Harap pilih berkas foto atau video yang ingin diunggah.');
        return;
      }

      if (driveStorageService.isConfigured && rawFile) {
        setIsUploadingDrive(true);
        const uploadRes = await driveStorageService.uploadFile({
          file: rawFile,
          type: mediaType,
          prokerTitle: _proker?.title || '',
        });
        setIsUploadingDrive(false);

        if (!uploadRes.success) {
          setFormError(uploadRes.error || 'Gagal mengunggah berkas ke Google Drive.');
          return;
        }

        finalUrl = uploadRes.url;
        driveMeta = {
          storage: 'google_drive',
          driveFileId: uploadRes.fileId,
          driveFolder: uploadRes.folderName,
          viewUrl: uploadRes.viewUrl,
          previewUrl: uploadRes.previewUrl,
        };
      } else {
        finalUrl = uploadedDataUrl;
      }
    } else {
      if (!mediaUrlInput.trim()) {
        setFormError('Tautan URL media wajib diisi.');
        return;
      }
      const rawUrl = mediaUrlInput.trim();
      const driveImage = mediaType === 'image' ? getGoogleDriveImageUrl(rawUrl) : null;
      finalUrl = driveImage || rawUrl;
      if (driveImage || getGoogleDriveEmbedUrl(rawUrl)) {
        driveMeta = {
          storage: 'google_drive',
          viewUrl: rawUrl,
          previewUrl: getGoogleDriveEmbedUrl(rawUrl),
        };
      }
    }

    const today = new Date();
    const formattedDate = today.toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });

    const newMedia = {
      id: `media-${Date.now()}`,
      type: mediaType,
      sourceType,
      url: finalUrl,
      title: derivedTitle,
      caption: mediaCaption.trim(),
      category: mediaCategory,
      fileName: uploadedFileName || null,
      fileSize: uploadedFileSize || null,
      uploadedAt: formattedDate,
      uploader: currentUser?.name || 'Panitia',
      ...driveMeta,
    };

    onAddMedia(newMedia);
    handleResetForm();
  };

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-2">
        <h4 className="font-extrabold text-xs text-slate-900">
          Dokumentasi <span className="font-semibold text-slate-400 tabular-nums">({mediaItems.length})</span>
        </h4>

        <div className="flex items-center gap-2 shrink-0">
          {!isGuest && (
            <a
              href={DPM_DRIVE_ROOT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[36px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition whitespace-nowrap"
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
              className="min-h-[36px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:bg-slate-300 disabled:text-slate-600 text-white font-bold text-xs transition cursor-pointer disabled:cursor-not-allowed whitespace-nowrap active:scale-95"
            >
              {isAddingMedia ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{isAddingMedia ? 'Tutup' : 'Tambah Media'}</span>
            </button>
          )}
        </div>
      </div>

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
                  setUploadedDataUrl(null);
                  setRawFile(null);
                  setUploadedFileName('');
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
                  setUploadedDataUrl(null);
                  setRawFile(null);
                  setUploadedFileName('');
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
            <div className="space-y-1.5">
              <label className="group flex flex-col items-center justify-center gap-1.5 px-4 py-5 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 hover:bg-slate-50 hover:border-slate-400 transition cursor-pointer text-center">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={mediaType === 'image' ? 'image/*' : 'video/mp4,video/webm,video/quicktime'}
                  onChange={handleFileChange}
                  className="hidden"
                />
                {uploadedFileName ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span className="text-xs font-semibold text-slate-900 truncate max-w-full px-2">
                      {uploadedFileName}
                    </span>
                    <span className="text-[11px] text-slate-500 tabular-nums">
                      {uploadedFileSize} · Klik untuk ganti file
                    </span>
                  </>
                ) : (
                  <>
                    <UploadCloud className="w-5 h-5 text-slate-400 group-hover:text-slate-600 transition" />
                    <span className="text-xs font-semibold text-slate-700">
                      Pilih {mediaType === 'image' ? 'foto' : 'video'} untuk diunggah
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {mediaType === 'image'
                        ? `JPG, PNG, WebP · maks. ${driveStorageService.isConfigured ? '10 MB' : '5 MB'}`
                        : `MP4, WebM, MOV · maks. ${driveStorageService.isConfigured ? '30 MB' : '25 MB'}`}
                    </span>
                  </>
                )}
              </label>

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
                {mediaType === 'video' ? 'Tautan Video (YouTube / Google Drive)' : 'Tautan Gambar / Google Drive'}
              </label>
              <input
                type="url"
                value={mediaUrlInput}
                onChange={(e) => setMediaUrlInput(e.target.value)}
                placeholder={
                  mediaType === 'video'
                    ? 'https://drive.google.com/... atau youtube.com/...'
                    : 'https://drive.google.com/...'
                }
                className="w-full h-10 bg-slate-50/70 border border-slate-200 rounded-xl px-3.5 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition"
              />
            </div>
          )}

          {/* Pratinjau ringkas */}
          {(uploadedDataUrl || mediaUrlInput) && (
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-950 aspect-video max-h-48 flex items-center justify-center">
              {mediaType === 'image' ? (
                <img
                  src={uploadedDataUrl || getGoogleDriveImageUrl(mediaUrlInput) || mediaUrlInput}
                  alt="Pratinjau"
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    e.target.style.display = 'none';
                  }}
                />
              ) : sourceType === 'url' && (getYouTubeEmbedUrl(mediaUrlInput) || getGoogleDriveEmbedUrl(mediaUrlInput)) ? (
                <iframe
                  src={getYouTubeEmbedUrl(mediaUrlInput) || getGoogleDriveEmbedUrl(mediaUrlInput)}
                  title="Pratinjau Video"
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                />
              ) : (
                <video
                  src={uploadedDataUrl || mediaUrlInput}
                  controls
                  className="w-full h-full object-contain"
                />
              )}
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
                  ? 'Mengunggah...'
                  : driveStorageService.isConfigured && sourceType === 'upload'
                    ? `Unggah ke Drive (${mediaType === 'image' ? 'Foto' : 'Video'})`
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

        <span className="text-[11px] text-slate-500 font-medium">
          Menampilkan <strong className="text-slate-800 font-black tabular-nums">{filteredMedia.length}</strong> dari <span className="tabular-nums">{mediaItems.length}</span> media
        </span>
      </div>

      {/* Media Grid / Empty State */}
      {filteredMedia.length === 0 ? (
        <div className="p-8 sm:p-12 text-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200 text-slate-400 flex items-center justify-center mx-auto shadow-2xs">
            <Camera className="w-6 h-6 stroke-[1.8]" />
          </div>
          <div className="max-w-sm mx-auto space-y-1">
            <h5 className="font-extrabold text-xs text-slate-800 tracking-tight">
              Belum Ada Dokumentasi {typeFilter === 'image' ? 'Foto' : typeFilter === 'video' ? 'Video' : 'Kegiatan'}
            </h5>
            <p className="text-[11px] text-slate-500 leading-normal">
              {isGuest
                ? 'Panitia belum mengunggah foto atau video dokumentasi resmi untuk kegiatan ini.'
                : 'Unggah foto keseruan kegiatan atau sematkan tautan video dokumentasi program kerja ini.'}
            </p>
          </div>
          {!isGuest && (
            <button
              type="button"
              onClick={() => setIsAddingMedia(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] h-10 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-xs transition cursor-pointer mt-2 active:scale-95"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="tracking-tight">Unggah Dokumentasi Sekarang</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
          {filteredMedia.map((item) => {
            const isVideo = item.type === 'video';
            const ytThumb = isVideo ? getYouTubeThumbnail(item.url) : null;

            return (
              <div
                key={item.id}
                className="group bg-white rounded-2xl border border-slate-200/90 shadow-2xs hover:shadow-card hover:border-slate-300 transition-all duration-200 overflow-hidden flex flex-col justify-between"
              >
                {/* Media Thumbnail Container */}
                <div 
                  onClick={() => setPreviewMediaItem(item)}
                  className="relative aspect-video bg-slate-900 cursor-pointer overflow-hidden flex items-center justify-center"
                >
                  {isVideo ? (
                    ytThumb ? (
                      <img
                        src={ytThumb}
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-slate-900 text-slate-400">
                        <Film className="w-10 h-10 opacity-40" />
                      </div>
                    )
                  ) : (
                    <img
                      src={item.url}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  )}

                  {/* Play Overlay Icon for Video */}
                  {isVideo && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30 group-hover:bg-black/40 transition">
                      <div className="w-10 h-10 rounded-full bg-red-600/90 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition">
                        <Play className="w-5 h-5 fill-white ml-0.5" />
                      </div>
                    </div>
                  )}

                  {/* Type Badge (Top Left) */}
                  <div className="absolute top-2 left-2 flex items-center gap-1">
                    <span className={`text-[10px] font-bold tracking-tight px-2 py-0.5 rounded-full backdrop-blur-xs flex items-center gap-1 ${
                      isVideo
                        ? 'bg-rose-600/90 text-white'
                        : 'bg-slate-900/80 text-white'
                    }`}>
                      {isVideo ? <Video className="w-3 h-3" /> : <Camera className="w-3 h-3" />}
                      <span>{isVideo ? 'Video' : 'Foto'}</span>
                    </span>
                  </div>

                  {/* Quick Action Overlay (Top Right) */}
                  <div className="absolute top-2 right-2 flex items-center gap-1 opacity-90 group-hover:opacity-100 transition">
                    {!isGuest && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteMedia(item.id);
                        }}
                        className="w-8 h-8 rounded-lg bg-black/60 hover:bg-rose-600 text-white flex items-center justify-center transition shadow-xs cursor-pointer active:scale-90"
                        title="Hapus media ini"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Media Card Info */}
                <div className="p-3 space-y-1.5 flex-1 flex flex-col justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                        {item.category || 'Dokumentasi'}
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium tracking-tight">
                        {item.uploadedAt}
                      </span>
                    </div>

                    <h5 className="font-black text-xs text-slate-900 tracking-tight line-clamp-1 group-hover:text-red-600 transition" title={item.title}>
                      {item.title}
                    </h5>

                    {item.caption && (
                      <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed tracking-normal font-normal">
                        {item.caption}
                      </p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400 font-medium tracking-normal truncate">
                      Oleh: {item.uploader || 'Panitia'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewMediaItem(item)}
                      className="min-h-[32px] px-2 py-1 text-[11px] font-bold text-red-600 hover:text-red-700 flex items-center gap-1 cursor-pointer transition active:scale-95"
                    >
                      <span className="tracking-tight">{isVideo ? 'Putar Video' : 'Lihat Penuh'}</span>
                      <Eye className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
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
