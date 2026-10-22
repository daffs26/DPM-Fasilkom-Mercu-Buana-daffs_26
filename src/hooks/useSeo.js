import { useEffect } from 'react';

const BASE_URL = 'https://dpm-fasilkom-mercubuana.vercel.app';
const DEFAULT_TITLE = 'DPM Fasilkom Universitas Mercu Buana | Portal Transparansi & Pengawasan Ormawa';
const DEFAULT_DESCRIPTION = 'Portal Resmi Dewan Perwakilan Mahasiswa Fasilkom Universitas Mercu Buana. Akselerasi transparansi anggaran kas, audit kepatuhan berkas LPJ, dan tata kelola program kerja ormawa.';

/**
 * Hook untuk mengelola metadata SEO secara dinamis per halaman
 * @param {Object} options
 * @param {string} options.title - Judul halaman spesifik
 * @param {string} options.description - Deskripsi konten halaman (maksimal 160 karakter)
 * @param {string} [options.path] - Rute URL halaman (contoh: '/publik/dashboard')
 * @param {string} [options.ogImage] - URL banner thumbnail jika berbeda dari default
 */
export function useSeo({ title, description, path = '', ogImage }) {
  useEffect(() => {
    // 1. Sinkronisasi Title
    const formattedTitle = title 
      ? (title.includes('DPM Fasilkom Universitas Mercu Buana') ? title : `${title} | DPM Fasilkom Universitas Mercu Buana`)
      : DEFAULT_TITLE;
    document.title = formattedTitle;

    // 2. Helper untuk update atau create meta tag
    const setMetaTag = (attrName, attrValue, content) => {
      if (!content) return;
      let el = document.querySelector(`meta[${attrName}="${attrValue}"]`);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attrName, attrValue);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    // 3. Helper untuk update canonical link
    const setCanonicalLink = (url) => {
      let link = document.querySelector('link[rel="canonical"]');
      if (!link) {
        link = document.createElement('link');
        link.setAttribute('rel', 'canonical');
        document.head.appendChild(link);
      }
      link.setAttribute('href', url);
    };

    // 4. Update Meta Deskripsi
    const effectiveDesc = description || DEFAULT_DESCRIPTION;
    setMetaTag('name', 'description', effectiveDesc);

    // 5. Update Open Graph & Twitter Card
    setMetaTag('property', 'og:title', formattedTitle);
    setMetaTag('property', 'og:description', effectiveDesc);
    setMetaTag('name', 'twitter:title', formattedTitle);
    setMetaTag('name', 'twitter:description', effectiveDesc);

    if (path) {
      const canonicalUrl = `${BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
      setMetaTag('property', 'og:url', canonicalUrl);
      setCanonicalLink(canonicalUrl);
    }

    if (ogImage) {
      const fullImageUrl = ogImage.startsWith('http') ? ogImage : `${BASE_URL}${ogImage.startsWith('/') ? ogImage : `/${ogImage}`}`;
      setMetaTag('property', 'og:image', fullImageUrl);
      setMetaTag('name', 'twitter:image', fullImageUrl);
    }

    // Scroll halus ke puncak saat berpindah halaman publik
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [title, description, path, ogImage]);
}

export default useSeo;
