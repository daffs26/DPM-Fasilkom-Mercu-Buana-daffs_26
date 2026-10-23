import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';

export const storageService = {
  /**
   * Upload berkas fisik ke Supabase Storage Bucket
   * @param {File} file - Berkas file dari input file
   * @param {'proposals' | 'lpj-documents' | 'receipts' | 'templates'} bucket
   * @param {string} folderPath - Subfolder tujuan (misal: 'bem/2025-2026')
  async uploadFile(file, bucket = 'proposals', folderPath = 'general') {
    // Aturan Batas Ukuran Dokumen Resmi:
    // Proposal & LPJ dibatasi maksimal 8 MB demi efisiensi kuota cloud bersama
    // (Kuota besar dialokasikan khusus untuk media foto/video Komisi Kominfo & Pengawasan)
    const isDocBucket = bucket === 'proposals' || bucket === 'lpj-documents';
    const MAX_DOC_BYTES = 8 * 1024 * 1024; // 8 MB
    const MAX_MEDIA_BYTES = 25 * 1024 * 1024; // 25 MB

    if (isDocBucket && file.size > MAX_DOC_BYTES) {
      const currentSizeMb = (file.size / (1024 * 1024)).toFixed(1);
      return {
        success: false,
        message: `Ukuran file berkas (${currentSizeMb} MB) melebihi batas maksimal 8 MB. Harap kompresi dokumen PDF Anda terlebih dahulu agar hemat kuota cloud bersama.`
      };
    }

    if (!isDocBucket && file.size > MAX_MEDIA_BYTES) {
      const currentSizeMb = (file.size / (1024 * 1024)).toFixed(1);
      return {
        success: false,
        message: `Ukuran berkas media (${currentSizeMb} MB) melebihi batas maksimal 25 MB.`
      };
    }

    if (!isSupabaseConfigured) {
      // Mock upload for local development without credentials
      const fakeUrl = URL.createObjectURL(file);
      return {
        success: true,
        publicUrl: fakeUrl,
        fileName: file.name,
        fileSize: `${(file.size / 1024).toFixed(1)} KB`,
        filePath: `${folderPath}/${Date.now()}_${file.name}`,
      };
    }

    try {
      const fileExt = file.name.split('.').pop();
      const sanitizedName = file.name
        .replace(/\.[^/.]+$/, '')
        .replace(/[^a-zA-Z0-9_-]/g, '_');
      const uniqueFileName = `${Date.now()}_${sanitizedName}.${fileExt}`;
      const filePath = `${folderPath}/${uniqueFileName}`;

      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: true,
        });

      if (error) {
        console.error('[storageService] Upload error:', error);
        return { success: false, message: error.message };
      }

      // Ambil Public URL
      const { data: publicUrlData } = supabase.storage
        .from(bucket)
        .getPublicUrl(data.path);

      const sizeStr = file.size > 1024 * 1024 
        ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.round(file.size / 1024)} KB`;

      return {
        success: true,
        publicUrl: publicUrlData.publicUrl,
        filePath: data.path,
        fileName: file.name,
        fileSize: sizeStr,
      };
    } catch (err) {
      console.error('[storageService] Unexpected error:', err);
      return { success: false, message: err.message };
    }
  },

  /**
   * Hapus file dari Supabase Storage
   */
  async deleteFile(bucket, filePath) {
    if (!isSupabaseConfigured || !filePath) return { success: true };

    const { error } = await supabase.storage.from(bucket).remove([filePath]);
    if (error) {
      return { success: false, message: error.message };
    }
    return { success: true };
  },
};
