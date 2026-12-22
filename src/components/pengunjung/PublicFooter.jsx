import React from 'react';
import { Link } from 'react-router-dom';
import { 
  MapPin, 
  ExternalLink,
  Globe,
  Building2,
  ChevronRight,
  Navigation
} from 'lucide-react';

const PORTAL_LINKS = [
  { label: 'Beranda Publik', shortLabel: 'Beranda', to: '/publik' },
  { label: 'Dashboard', shortLabel: 'Dashboard', to: '/publik/dashboard' },
  { label: 'Pengawasan', shortLabel: 'Pengawasan', to: '/publik/pengawasan' },
  { label: 'Program Kerja', shortLabel: 'Program Kerja', to: '/publik/proker' },
  { label: 'Struktur DPM', shortLabel: 'Struktur DPM', to: '/publik/struktur' },
];

const KOMISI_ITEMS = [
  { label: 'Pimpinan / BPH', bold: true },
  { label: 'Komisi Pengawasan', bold: false },
  { label: 'Komisi Keuangan', bold: false },
  { label: 'Komisi Kominfo', bold: false },
];

const MAPS_URL = 'https://maps.app.goo.gl/4eQGniqT4qR9kShe8';
const IG_URL = 'https://www.instagram.com/dpmfasilkom.umb?exln=ZDNlZDc0MzIxNw==';
const LINKEDIN_URL = 'https://www.linkedin.com/company/dewan-perwakilan-mahasiswa-dpm-fakultas-ilmu-komputer-universitas-mercu-buana/';
const UMB_URL = 'https://mercubuana.ac.id';

function InstagramIcon({ className = 'w-4 h-4 fill-current' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
    </svg>
  );
}

function LinkedInIcon({ className = 'w-4 h-4 fill-current' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
    </svg>
  );
}

export default function PublicFooter() {
  return (
    <footer className="border-t border-slate-200/90 bg-white text-slate-600 transition-colors">
      {/* ── LAYOUT MOBILE (< lg): Efisien, Terstruktur & Seimbang ── */}
      <div className="lg:hidden px-4 pt-6 pb-5 space-y-5">
        {/* Brand & Ringkasan */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-slate-200/90 p-1.5 flex items-center justify-center shadow-2xs shrink-0">
              <img
                src="/logos/logo-dpm.png"
                alt="Logo DPM Fasilkom Universitas Mercu Buana"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <h3 className="font-black text-slate-900 text-sm leading-tight tracking-tight">
                DPM FASILKOM UMB
              </h3>
              <p className="text-[10.5px] font-bold text-[#8B1015] tracking-wide uppercase mt-0.5">
                Lembaga Legislatif Mahasiswa
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-500 leading-relaxed">
            Lembaga legislatif mahasiswa Fakultas Ilmu Komputer Universitas Mercu Buana untuk tata kelola transparan dan pengawasan program kerja ormawa.
          </p>

          {/* Kanal Sosial (3 kolom rata, target sentuh 44px) */}
          <div className="grid grid-cols-3 gap-2">
            <a
              href={IG_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="Instagram DPM FASILKOM UMB"
              className="min-h-[44px] px-2.5 rounded-xl bg-slate-950 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition touch-manipulation"
            >
              <InstagramIcon className="w-3.5 h-3.5 fill-current shrink-0" />
              <span>Instagram</span>
            </a>
            <a
              href={LINKEDIN_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="LinkedIn Resmi DPM FASILKOM UMB"
              className="min-h-[44px] px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 text-[11px] font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition touch-manipulation"
            >
              <LinkedInIcon className="w-3.5 h-3.5 fill-current shrink-0" />
              <span>LinkedIn</span>
            </a>
            <a
              href={UMB_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="Situs Resmi Universitas Mercu Buana"
              className="min-h-[44px] px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 text-[11px] font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] transition touch-manipulation"
            >
              <Globe className="w-3.5 h-3.5 shrink-0" />
              <span>UMB</span>
            </a>
          </div>
        </div>

        {/* Navigasi Portal (Grid 2 kolom rapi) */}
        <div className="pt-4 border-t border-slate-100 space-y-2.5">
          <h4 className="text-[10.5px] font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#8B1015]" />
            <span>Akses Portal</span>
          </h4>
          <nav aria-label="Navigasi Footer" className="grid grid-cols-2 gap-2">
            {PORTAL_LINKS.map((item, idx) => (
              <Link
                key={item.to}
                to={item.to}
                className={`min-h-[44px] px-3 rounded-xl bg-slate-50/80 hover:bg-red-50/70 border border-slate-200/70 hover:border-red-200 text-xs font-semibold text-slate-700 hover:text-red-700 flex items-center justify-between transition touch-manipulation active:scale-[0.98] ${
                  idx === PORTAL_LINKS.length - 1 ? 'col-span-2' : ''
                }`}
              >
                <span>{item.shortLabel}</span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              </Link>
            ))}
          </nav>
        </div>

        {/* Komisi (Badge rapat satu baris bungkus, tanpa ruang kosong timpang) */}
        <div className="space-y-2">
          <h4 className="text-[10.5px] font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
            <span>Struktur &amp; Komisi</span>
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {KOMISI_ITEMS.map((k) => (
              <span
                key={k.label}
                className={`px-2.5 py-1 rounded-lg border text-[11px] ${
                  k.bold
                    ? 'bg-red-50/70 border-red-200/70 text-[#8B1015] font-bold'
                    : 'bg-white border-slate-200/80 text-slate-600 font-medium'
                }`}
              >
                {k.label}
              </span>
            ))}
          </div>
        </div>

        {/* Kartu Sekretariat Horizontal Ringkas */}
        <div className="pt-4 border-t border-slate-100 space-y-2">
          <h4 className="text-[10.5px] font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5 text-[#8B1015]" />
            <span>&amp; Lokasi</span>
          </h4>
          <a
            href={MAPS_URL}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-3 p-2.5 rounded-2xl border border-slate-200/90 bg-slate-50/60 hover:bg-white transition active:scale-[0.99] touch-manipulation"
          >
            <div className="relative w-20 h-[68px] rounded-xl overflow-hidden bg-slate-100 border border-slate-200/80 shrink-0">
              <img
                src="/images/google-maps-mercubuana.png"
                alt="Peta Universitas Mercu Buana"
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover object-center"
              />
              <span className="absolute bottom-1 right-1 w-5 h-5 rounded-md bg-white/95 border border-slate-200 flex items-center justify-center shadow-2xs">
                <MapPin className="w-3 h-3 text-red-600" />
              </span>
            </div>
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="font-extrabold text-xs text-slate-900 leading-tight truncate">
                Universitas Mercu Buana
              </p>
              <p className="text-[11px] text-slate-500 leading-snug">
                Jl. Meruya Selatan No. 1, Jakarta Barat
              </p>
            </div>
            <span className="shrink-0 min-h-[44px] min-w-[44px] px-3 rounded-xl bg-white border border-slate-200/90 text-red-700 text-[11px] font-bold flex items-center justify-center gap-1 shadow-2xs">
              <Navigation className="w-3.5 h-3.5 text-red-600" />
              <span>Rute</span>
            </span>
          </a>
        </div>
      </div>

      {/* ── LAYOUT DESKTOP (>= lg): Utuh 3 Kolom ── */}
      <div className="hidden lg:block max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-10">
        <div className="grid grid-cols-12 gap-8 items-start">
          
          {/* Kolom 1: Brand & Profil Organisasi */}
          <div className="col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200/90 p-1.5 flex items-center justify-center shadow-2xs shrink-0">
                <img 
                  src="/logos/logo-dpm.png" 
                  alt="Logo DPM Fasilkom Universitas Mercu Buana" 
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-contain" 
                />
              </div>
              <div className="min-w-0">
                <h3 className="font-black text-slate-900 text-lg leading-tight tracking-tight">
                  DPM FASILKOM UMB
                </h3>
                <p className="text-xs font-bold text-[#8B1015] tracking-wide uppercase mt-0.5">
                  Lembaga Legislatif Mahasiswa
                </p>
              </div>
            </div>

            <div className="w-14 h-0.5 bg-[#8B1015]/40 rounded-full" />

            <p className="text-xs text-slate-500 leading-relaxed max-w-md">
              Lembaga legislatif mahasiswa Fakultas Ilmu Komputer Universitas Mercu Buana. Berkomitmen menegakkan tata kelola transparan, fungsi aspirasi berbobot, dan pengawasan program kerja yang akuntabel.
            </p>

            {/* Tombol Media Sosial Desktop */}
            <div className="flex items-center gap-2.5 pt-1">
              <a 
                href={IG_URL}
                target="_blank" 
                rel="noreferrer" 
                aria-label="Instagram DPM FASILKOM UMB"
                className="w-10 h-10 rounded-xl bg-slate-950 text-white flex items-center justify-center shadow-2xs hover:bg-[#8B1015] hover:scale-105 transition-all duration-200 active:scale-95"
              >
                <InstagramIcon />
              </a>

              <a 
                href={LINKEDIN_URL}
                target="_blank" 
                rel="noreferrer" 
                aria-label="LinkedIn Resmi DPM FASILKOM UMB"
                className="w-10 h-10 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 flex items-center justify-center hover:bg-slate-100 hover:border-slate-300 hover:scale-105 transition-all duration-200 active:scale-95"
              >
                <LinkedInIcon />
              </a>

              <a 
                href={UMB_URL}
                target="_blank" 
                rel="noreferrer" 
                aria-label="Situs Resmi Universitas Mercu Buana"
                className="w-10 h-10 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 flex items-center justify-center hover:bg-red-50 hover:text-red-700 hover:border-red-200 hover:scale-105 transition-all duration-200 active:scale-95"
              >
                <Globe className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Kolom 2 & 3: Navigasi & Struktur Organisasi */}
          <div className="col-span-4 grid grid-cols-2 gap-6">
            {/* Sub-kolom: Akses Portal */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#8B1015]" />
                <span>Akses Portal</span>
              </h4>
              <ul className="space-y-1 text-xs">
                {PORTAL_LINKS.map((item) => (
                  <li key={item.to}>
                    <Link 
                      to={item.to}
                      className="min-h-[44px] py-1.5 px-2 -mx-2 rounded-lg text-slate-600 hover:text-red-700 hover:bg-red-50/60 font-medium transition flex items-center justify-between group"
                    >
                      <span>{item.label}</span>
                      <ChevronRight className="w-3 h-3 text-slate-300 group-hover:text-red-600 group-hover:translate-x-0.5 transition" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Sub-kolom: Komisi & BPH */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                <span>Komisi</span>
              </h4>
              <ul className="space-y-1 text-xs text-slate-500">
                {KOMISI_ITEMS.map((k) => (
                  <li key={k.label} className="min-h-[44px] py-1.5 flex items-center gap-2">
                    <span className="w-1 h-1 rounded-full bg-slate-300 shrink-0" />
                    <span className={k.bold ? 'font-semibold text-slate-700' : ''}>{k.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Kolom 4: Sekretariat & Tampilan Google Maps */}
          <div className="col-span-4 space-y-3">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-[#8B1015]" />
              <span>Sekretariat &amp; Lokasi</span>
            </h4>
            
            <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs flex flex-col group">
              <a
                href={MAPS_URL}
                target="_blank"
                rel="noreferrer"
                className="relative w-full h-44 bg-slate-100 overflow-hidden block cursor-pointer"
                title="Buka lokasi di Google Maps"
              >
                <img 
                  src="/images/google-maps-mercubuana.png" 
                  alt="Tampilan Peta Google Maps Universitas Mercu Buana"
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />
                <div className="absolute top-2.5 left-2.5 bg-white/95 backdrop-blur-xs px-2.5 py-1.5 rounded-lg border border-slate-200/80 shadow-xs flex items-center gap-1.5 max-w-[85%]">
                  <MapPin className="w-3.5 h-3.5 text-red-600 shrink-0" />
                  <span className="text-[11px] font-bold text-slate-800 truncate">
                    Universitas Mercu Buana
                  </span>
                </div>
                <div className="absolute top-2.5 right-2.5 bg-white/90 hover:bg-white p-1.5 rounded-lg border border-slate-200/80 shadow-xs text-slate-600 group-hover:text-red-700 transition">
                  <ExternalLink className="w-3 h-3" />
                </div>
              </a>

              <div className="p-3.5 bg-slate-50/70 border-t border-slate-200/80 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-extrabold text-xs text-slate-900 leading-tight truncate">
                    Gedung FASILKOM
                  </p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    Jl. Meruya Selatan No. 1, Jakarta Barat
                  </p>
                </div>
                <a
                  href={MAPS_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 min-h-[44px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-red-50 text-red-700 hover:text-red-800 border border-slate-200/90 hover:border-red-200 font-bold text-xs transition flex items-center gap-1.5 shadow-2xs active:scale-95"
                >
                  <Navigation className="w-3.5 h-3.5 text-red-600 group-hover:rotate-12 transition-transform" />
                  <span>Petunjuk Arah</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="bg-slate-50/70 text-slate-600 py-3 sm:py-4 px-4 sm:px-6 lg:px-8 border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-1 sm:gap-2.5 text-center sm:text-left">
          <p className="hidden sm:block text-[11px] text-slate-500 font-medium leading-relaxed">
            Dewan Perwakilan Mahasiswa Fakultas Ilmu Komputer Universitas Mercu Buana periode 2026/2027.
          </p>
          <p className="text-[11px] text-slate-500 sm:text-slate-400 font-medium shrink-0">
            © 2026 DPM FASILKOM UMB<span className="sm:hidden"> · Periode 2026/2027</span><span className="hidden sm:inline">. Hak cipta dilindungi.</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
