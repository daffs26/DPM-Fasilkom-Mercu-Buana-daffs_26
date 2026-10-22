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

export default function PublicFooter() {
  return (
    <footer className="border-t border-slate-200/90 bg-white text-slate-600 transition-colors">
      {/* Konten Utama Footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-8 sm:pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-8 items-start">
          
          {/* Kolom 1: Brand & Profil Organisasi */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white border border-slate-200/90 p-1.5 flex items-center justify-center shadow-2xs shrink-0">
                <img 
                  src="/logos/logo-dpm.png" 
                  alt="Logo DPM Fasilkom Universitas Mercu Buana" 
                  className="w-full h-full object-contain" 
                />
              </div>
              <div>
                <h3 className="font-black text-slate-900 text-base sm:text-lg leading-tight tracking-tight">
                  DPM FASILKOM UMB
                </h3>
                <p className="text-[11px] sm:text-xs font-bold text-[#8B1015] tracking-wide uppercase mt-0.5">
                  Parlemen Aspiratif &amp; Transparan
                </p>
              </div>
            </div>

            <div className="w-14 h-0.5 bg-[#8B1015]/40 rounded-full" />

            <p className="text-xs text-slate-500 leading-relaxed max-w-sm sm:max-w-md">
              Lembaga legislatif mahasiswa Fakultas Ilmu Komputer Universitas Mercu Buana. Berkomitmen menegakkan tata kelola transparan, fungsi aspirasi berbobot, dan pengawasan program kerja yang akuntabel.
            </p>

            {/* Tombol Media Sosial (Touch Target Ramah Mobile) */}
            <div className="flex items-center gap-2.5 pt-1">
              <a 
                href="https://www.instagram.com/dpmfasilkom.umb?exln=ZDNlZDc0MzIxNw==" 
                target="_blank" 
                rel="noreferrer" 
                aria-label="Instagram DPM FASILKOM UMB"
                className="w-10 h-10 rounded-xl bg-slate-950 text-white flex items-center justify-center shadow-2xs hover:bg-[#8B1015] hover:scale-105 transition-all duration-200 active:scale-95 touch-manipulation"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/>
                </svg>
              </a>

              <a 
                href="https://www.linkedin.com/company/dewan-perwakilan-mahasiswa-dpm-fakultas-ilmu-komputer-universitas-mercu-buana/" 
                target="_blank" 
                rel="noreferrer" 
                aria-label="LinkedIn Resmi DPM FASILKOM UMB"
                className="w-10 h-10 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 flex items-center justify-center hover:bg-slate-100 hover:border-slate-300 hover:scale-105 transition-all duration-200 active:scale-95 touch-manipulation"
              >
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                  <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/>
                </svg>
              </a>

              <a 
                href="https://mercubuana.ac.id" 
                target="_blank" 
                rel="noreferrer" 
                aria-label="Situs Resmi Universitas Mercu Buana"
                className="w-10 h-10 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 flex items-center justify-center hover:bg-red-50 hover:text-red-700 hover:border-red-200 hover:scale-105 transition-all duration-200 active:scale-95 touch-manipulation"
              >
                <Globe className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Kolom 2 & 3: Navigasi & Struktur Organisasi */}
          {/* Pada Mobile: DITATA MENJADI 2 KOLOM BERDAMPINGAN (Efisien & Ringkas) */}
          <div className="lg:col-span-4 grid grid-cols-2 gap-4 sm:gap-6 py-4 sm:py-0 border-y border-slate-100 sm:border-y-0">
            {/* Sub-kolom: Akses Portal */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#8B1015]" />
                <span>Akses Portal</span>
              </h4>
              <ul className="space-y-1 text-xs">
                <li>
                  <Link 
                    to="/publik" 
                    className="min-h-[38px] py-1.5 px-2 -mx-2 rounded-lg text-slate-600 hover:text-red-700 hover:bg-red-50/60 font-medium transition flex items-center justify-between group touch-manipulation"
                  >
                    <span>Beranda Publik</span>
                    <ChevronRight className="w-3 h-3 text-slate-300 group-hover:text-red-600 group-hover:translate-x-0.5 transition" />
                  </Link>
                </li>
                <li>
                  <Link 
                    to="/publik/dashboard" 
                    className="min-h-[38px] py-1.5 px-2 -mx-2 rounded-lg text-slate-600 hover:text-red-700 hover:bg-red-50/60 font-medium transition flex items-center justify-between group touch-manipulation"
                  >
                    <span>Dashboard</span>
                    <ChevronRight className="w-3 h-3 text-slate-300 group-hover:text-red-600 group-hover:translate-x-0.5 transition" />
                  </Link>
                </li>
                <li>
                  <Link 
                    to="/publik/pengawasan" 
                    className="min-h-[38px] py-1.5 px-2 -mx-2 rounded-lg text-slate-600 hover:text-red-700 hover:bg-red-50/60 font-medium transition flex items-center justify-between group touch-manipulation"
                  >
                    <span>Pengawasan</span>
                    <ChevronRight className="w-3 h-3 text-slate-300 group-hover:text-red-600 group-hover:translate-x-0.5 transition" />
                  </Link>
                </li>
                <li>
                  <Link 
                    to="/publik/proker" 
                    className="min-h-[38px] py-1.5 px-2 -mx-2 rounded-lg text-slate-600 hover:text-red-700 hover:bg-red-50/60 font-medium transition flex items-center justify-between group touch-manipulation"
                  >
                    <span>Program Kerja</span>
                    <ChevronRight className="w-3 h-3 text-slate-300 group-hover:text-red-600 group-hover:translate-x-0.5 transition" />
                  </Link>
                </li>
                <li>
                  <Link 
                    to="/publik/struktur" 
                    className="min-h-[38px] py-1.5 px-2 -mx-2 rounded-lg text-slate-600 hover:text-red-700 hover:bg-red-50/60 font-medium transition flex items-center justify-between group touch-manipulation"
                  >
                    <span>Struktur DPM</span>
                    <ChevronRight className="w-3 h-3 text-slate-300 group-hover:text-red-600 group-hover:translate-x-0.5 transition" />
                  </Link>
                </li>
              </ul>
            </div>

            {/* Sub-kolom: Komisi & BPH */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                <span>Komisi</span>
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-500">
                <li className="py-1 flex items-center gap-2">
                  <span className="w-1 h-1 rounded-full bg-slate-300 shrink-0" />
                  <span className="font-semibold text-slate-700">Pimpinan / BPH</span>
                </li>
                <li className="py-1 flex items-center gap-2">
                  <span className="w-1 h-1 rounded-full bg-slate-300 shrink-0" />
                  <span>Komisi Pengawasan</span>
                </li>
                <li className="py-1 flex items-center gap-2">
                  <span className="w-1 h-1 rounded-full bg-slate-300 shrink-0" />
                  <span>Komisi Keuangan</span>
                </li>
                <li className="py-1 flex items-center gap-2">
                  <span className="w-1 h-1 rounded-full bg-slate-300 shrink-0" />
                  <span>Komisi Kominfo</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Kolom 4: Sekretariat & Tampilan Google Maps */}
          <div className="lg:col-span-4 space-y-3">
            <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-[#8B1015]" />
              <span>Sekretariat &amp; Lokasi</span>
            </h4>
            
            {/* Kartu Tampilan Google Maps */}
            <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs flex flex-col group">
              {/* Gambar Tampilan Google Maps Interaktif */}
              <a
                href="https://maps.app.goo.gl/4eQGniqT4qR9kShe8"
                target="_blank"
                rel="noreferrer"
                className="relative w-full h-40 sm:h-44 bg-slate-100 overflow-hidden block cursor-pointer"
                title="Buka lokasi di Google Maps"
              >
                <img 
                  src="/images/google-maps-mercubuana.png" 
                  alt="Tampilan Peta Google Maps Universitas Mercu Buana"
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                />

                {/* Gradient Vignette & Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />

                {/* Floating Google Maps Overlay Badge */}
                <div className="absolute top-2.5 left-2.5 bg-white/95 backdrop-blur-xs px-2.5 py-1.5 rounded-lg border border-slate-200/80 shadow-xs flex items-center gap-1.5 max-w-[85%]">
                  <MapPin className="w-3.5 h-3.5 text-red-600 shrink-0" />
                  <span className="text-[11px] font-bold text-slate-800 truncate">
                    Universitas Mercu Buana
                  </span>
                </div>

                {/* Quick Hint Icon di Sudut Kanan Atas */}
                <div className="absolute top-2.5 right-2.5 bg-white/90 hover:bg-white p-1.5 rounded-lg border border-slate-200/80 shadow-xs text-slate-600 group-hover:text-red-700 transition">
                  <ExternalLink className="w-3 h-3" />
                </div>
              </a>

              {/* Info Box & Direct Google Maps Direction CTA */}
              <div className="p-3 sm:p-3.5 bg-slate-50/70 border-t border-slate-200/80 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-extrabold text-xs text-slate-900 leading-tight truncate">
                    Gedung FASILKOM
                  </p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">
                    Jl. Meruya Selatan No. 1, Jakarta Barat
                  </p>
                </div>
                
                <a
                  href="https://maps.app.goo.gl/4eQGniqT4qR9kShe8"
                  target="_blank"
                  rel="noreferrer"
                  className="shrink-0 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-red-50 text-red-700 hover:text-red-800 border border-slate-200/90 hover:border-red-200 font-bold text-xs transition flex items-center gap-1.5 shadow-2xs touch-manipulation active:scale-95"
                >
                  <Navigation className="w-3.5 h-3.5 text-red-600 group-hover:rotate-12 transition-transform" />
                  <span>Petunjuk Arah</span>
                </a>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Bottom Bar Putih Bersih & Responsif Mobile */}
      <div className="bg-slate-50/70 text-slate-600 py-4 px-4 sm:px-6 lg:px-8 border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2.5 text-center sm:text-left">
          <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
            Dewan Perwakilan Mahasiswa Fakultas Ilmu Komputer Universitas Mercu Buana periode 2026/2027.
          </p>
          <p className="text-[11px] text-slate-400 font-medium shrink-0">
            © 2026 DPM FASILKOM UMB. Hak cipta dilindungi.
          </p>
        </div>
      </div>
    </footer>
  );
}
