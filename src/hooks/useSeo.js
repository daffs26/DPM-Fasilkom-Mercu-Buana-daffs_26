import { useEffect } from 'react';

const BASE_URL = 'https://dpm-fasilkom.vercel.app';
const DEFAULT_TITLE = 'DPM Fasilkom Universitas Mercu Buana | Portal Informasi & Pengawasan Ormawa';
const DEFAULT_DESCRIPTION = 'Portal Resmi Dewan Perwakilan Mahasiswa Fasilkom Universitas Mercu Buana. Monitoring anggaran ormawa, evaluasi kinerja 5 pilar, dan linimasa program kerja.';

const ROUTE_BREADCRUMB_LABELS = {
  '/publik': 'Beranda',
  '/publik/dashboard': 'Dashboard Publik',
  '/publik/pengawasan': 'Pengawasan & Audit',
  '/publik/proker': 'Program Kerja Ormawa',
  '/publik/struktur': 'Struktur Organisasi DPM',
};

/**
 * Hook untuk mengelola metadata SEO, Open Graph, dan Breadcrumb JSON-LD secara dinamis per halaman
 * @param {Object} options
 * @param {string} options.title - Judul halaman spesifik
 * @param {string} options.description - Deskripsi konten halaman (maksimal 160 karakter)
 * @param {string} [options.path] - Rute URL halaman (contoh: '/publik/dashboard')
 * @param {string} [options.ogImage] - URL banner thumbnail jika berbeda dari default
 */
export function useSeo({ title, description, path = '', ogImage }) {
  useEffect(() => {
    const formattedTitle = title
      ? (title.includes('DPM Fasilkom') ? title : `${title} | DPM Fasilkom Universitas Mercu Buana`)
      : DEFAULT_TITLE;
    document.title = formattedTitle;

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

    const setCanonicalLink = (url) => {
      let link = document.querySelector('link[rel="canonical"]');
      if (!link) {
        link = document.createElement('link');
        link.setAttribute('rel', 'canonical');
        document.head.appendChild(link);
      }
      link.setAttribute('href', url);
    };

    const effectiveDesc = description || DEFAULT_DESCRIPTION;
    const normalizedPath = path ? (path.startsWith('/') ? path : `/${path}`) : '/';
    const canonicalUrl = normalizedPath === '/publik' || normalizedPath === '/'
      ? `${BASE_URL}/`
      : `${BASE_URL}${normalizedPath}`;

    setMetaTag('name', 'description', effectiveDesc);
    setMetaTag('property', 'og:title', formattedTitle);
    setMetaTag('property', 'og:description', effectiveDesc);
    setMetaTag('property', 'og:url', canonicalUrl);
    setMetaTag('name', 'twitter:title', formattedTitle);
    setMetaTag('name', 'twitter:description', effectiveDesc);
    setMetaTag('name', 'twitter:url', canonicalUrl);
    setCanonicalLink(canonicalUrl);

    if (ogImage) {
      const fullImageUrl = ogImage.startsWith('http')
        ? ogImage
        : `${BASE_URL}${ogImage.startsWith('/') ? ogImage : `/${ogImage}`}`;
      setMetaTag('property', 'og:image', fullImageUrl);
      setMetaTag('name', 'twitter:image', fullImageUrl);
    }

    // Dynamic BreadcrumbList JSON-LD for SEO & AEO
    const pageLabel = ROUTE_BREADCRUMB_LABELS[normalizedPath];
    const breadcrumbItems = [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Beranda DPM Fasilkom UMB',
        item: `${BASE_URL}/`
      }
    ];
    if (pageLabel && normalizedPath !== '/publik' && normalizedPath !== '/') {
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 2,
        name: pageLabel,
        item: canonicalUrl
      });
    }

    let ldEl = document.getElementById('dynamic-seo-breadcrumb');
    if (!ldEl) {
      ldEl = document.createElement('script');
      ldEl.id = 'dynamic-seo-breadcrumb';
      ldEl.type = 'application/ld+json';
      document.head.appendChild(ldEl);
    }
    ldEl.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbItems
    });

    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [title, description, path, ogImage]);
}

export default useSeo;
