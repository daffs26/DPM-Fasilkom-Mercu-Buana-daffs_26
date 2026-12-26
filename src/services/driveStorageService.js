/**
 * Google Drive Upload Service (Opsi A: via Google Apps Script Web App)
 *
 * File langsung tersimpan di kuota Google Drive 5 TB pemilik akun,
 * dipisahkan otomatis berdasarkan format:
 *   - Foto  -> 03 - Dokumentasi Foto & Video/Foto/<Nama Proker>/
 *   - Video -> 03 - Dokumentasi Foto & Video/Video/<Nama Proker>/
 *   - Proposal / LPJ / Nota -> folder kategori masing-masing
 *
 * Konfigurasi via Vercel Environment Variables / .env.local:
 *   - VITE_GOOGLE_DRIVE_UPLOAD_URL   (Web App URL dari script.google.com)
 *   - VITE_GOOGLE_DRIVE_UPLOAD_TOKEN (Opsional secret token, cocok dengan Script Property UPLOAD_SECRET)
 */

export const DPM_DRIVE_ROOT_ID = '1pxA3i5qguQ8P0fsdIGoD_wvVj7Szmk36';
export const DPM_DRIVE_ROOT_URL = `https://drive.google.com/drive/folders/${DPM_DRIVE_ROOT_ID}`;

export const MAX_DRIVE_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_DRIVE_VIDEO_BYTES = 30 * 1024 * 1024; // 30 MB

const DRIVE_UPLOAD_URL = (import.meta.env.VITE_GOOGLE_DRIVE_UPLOAD_URL || '').trim();
const DRIVE_UPLOAD_TOKEN = (import.meta.env.VITE_GOOGLE_DRIVE_UPLOAD_TOKEN || '').trim();
const IS_PUBLIC_APP = (import.meta.env.VITE_APP_MODE || '').trim().toLowerCase() === 'public';

export const isDriveUploadConfigured = Boolean(DRIVE_UPLOAD_URL) && !IS_PUBLIC_APP;

export function extractGoogleDriveFileId(url) {
  if (!url) return null;
  const s = String(url);
  const fileMatch = s.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (fileMatch) return fileMatch[1];
  const openMatch = s.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (openMatch && s.includes('drive.google.com')) return openMatch[1];
  return null;
}

export function getGoogleDriveImageUrl(url, size = 1200) {
  const id = extractGoogleDriveFileId(url);
  return id ? `https://drive.google.com/thumbnail?id=${id}&sz=w${size}` : null;
}

export function getGoogleDrivePreviewUrl(url) {
  const id = extractGoogleDriveFileId(url);
  return id ? `https://drive.google.com/file/d/${id}/preview` : null;
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const commaIdx = result.indexOf(',');
      resolve(commaIdx !== -1 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas lokal.'));
    reader.readAsDataURL(file);
  });
}

export const driveStorageService = {
  isConfigured: isDriveUploadConfigured,
  rootUrl: DPM_DRIVE_ROOT_URL,

  /**
   * Unggah file foto/video/dokumen ke folder Google Drive sesuai format.
   * @param {Object} params
   * @param {File} params.file
   * @param {'image'|'video'|'proposal'|'lpj'|'receipt'|'other'} params.type
   * @param {string} [params.prokerTitle]
   */
  async uploadFile({ file, type, prokerTitle = '' }) {
    if (!file) {
      return { success: false, error: 'Berkas tidak ditemukan.' };
    }

    if (!isDriveUploadConfigured) {
      return {
        success: false,
        notConfigured: true,
        error:
          'Endpoint upload Google Drive (VITE_GOOGLE_DRIVE_UPLOAD_URL) belum diatur. Upload manual ke folder Drive lalu tempel tautan URL.',
      };
    }

    if (type === 'image') {
      if (!file.type.startsWith('image/')) {
        return { success: false, error: 'Format harus berupa foto (JPG, PNG, WebP).' };
      }
      if (file.size > MAX_DRIVE_IMAGE_BYTES) {
        return {
          success: false,
          error: 'Ukuran foto melebihi batas 10 MB untuk upload langsung. Kompres foto atau upload manual ke Drive.',
        };
      }
    }

    if (type === 'video') {
      if (!file.type.startsWith('video/')) {
        return { success: false, error: 'Format harus berupa video (MP4, WebM, MOV).' };
      }
      if (file.size > MAX_DRIVE_VIDEO_BYTES) {
        return {
          success: false,
          tooLarge: true,
          error:
            'Ukuran video melebihi 30 MB. Silakan upload langsung ke folder Google Drive 5 TB lalu tempel tautan URL-nya di tab Link URL.',
        };
      }
    }

    try {
      const base64Data = await fileToBase64(file);
      const response = await fetch(DRIVE_UPLOAD_URL, {
        method: 'POST',
        // text/plain menghindari CORS preflight OPTIONS pada Google Apps Script Web App
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          token: DRIVE_UPLOAD_TOKEN || undefined,
          fileName: file.name,
          mimeType: file.type || (type === 'video' ? 'video/mp4' : 'image/jpeg'),
          base64Data,
          type,
          prokerTitle,
        }),
      });

      const data = await response.json();
      if (!data?.success) {
        return {
          success: false,
          error: data?.error || 'Google Drive menolak unggahan. Periksa izin & token Apps Script.',
        };
      }

      const sizeInKb = Math.round(file.size / 1024);
      const fileSize = sizeInKb > 1024 ? `${(sizeInKb / 1024).toFixed(1)} MB` : `${sizeInKb} KB`;

      return {
        success: true,
        fileId: data.fileId,
        fileName: data.fileName || file.name,
        fileSize,
        folderName: data.folderName || '',
        viewUrl: data.viewUrl,
        previewUrl: data.previewUrl,
        directImageUrl: data.directImageUrl,
        url: type === 'image' ? data.directImageUrl || data.viewUrl : data.viewUrl,
      };
    } catch (err) {
      return {
        success: false,
        error: err?.message || 'Koneksi ke Google Drive gagal. Pastikan Web App URL aktif dan akses diset Anyone.',
      };
    }
  },
};
