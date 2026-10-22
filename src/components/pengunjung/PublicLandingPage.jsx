import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '@/store/useStore';
import { useShallow } from 'zustand/react/shallow';
import { 
  Layers, 
  ArrowRight, 
  ArrowUpRight,
  Compass, 
  TrendingUp, 
  Users2,
  Search,
  ShieldCheck,
  CheckCircle2,
  PieChart
} from 'lucide-react';
import { formatRupiah } from '@/utils/formatters';
import logoDpm from '@/assets/logos/logo-dpm.png';

const ORMAWA_THEME_COLORS = {
  dpm: '#DC2626',
  bem: '#0284C7',
  himti: '#1E3A8A',
  himsisfo: '#9A7B56'
};

export default function PublicLandingPage() {
  const { ormawas = [], prokers = [] } = useStore(useShallow(state => ({
    ormawas: state.ormawas,
    prokers: state.prokers
  })));

  // Live Metrics
  const totalProkers = prokers.length;
  const totalSerapan = ormawas.reduce((acc, o) => acc + (o.serapanAnggaran || 0), 0);
  const totalPagu = ormawas.reduce((acc, o) => acc + (o.paguAnggaran || 0), 0);
  const totalSerapanPercent = totalPagu > 0 ? Math.round((totalSerapan / totalPagu) * 100) : 0;

  const featureCards = [
    {
      num: '01',
      icon: Search,
      title: 'Transparansi Anggaran Kas',
      desc: 'Pantau serapan kas dan alokasi dana kemahasiswaan setiap ormawa secara terbuka tanpa batasan akses login.',
      badges: [
        { label: `${formatRupiah(totalSerapan)} Terpakai`, cls: 'bg-red-50 text-red-700 border-red-200/70' },
        { label: `${totalSerapanPercent}% Realisasi`, cls: 'bg-slate-100 text-slate-700 border-slate-200/80' }
      ],
      link: '/publik/dashboard',
      cta: 'Buka Dashboard Anggaran'
    },
    {
      num: '02',
      icon: Layers,
      title: 'Pengawasan & Audit LPJ',
      desc: 'Penilaian kepatuhan berkas LPJ, matriks skor audit ormawa, dan catatan regulasi oleh Komisi Pengawasan.',
      badges: [
        { label: 'Audit Kepatuhan', cls: 'bg-slate-100 text-slate-800 border-slate-200/80' },
        { label: 'Skor Transparan', cls: 'bg-slate-100 text-slate-700 border-slate-200/80' }
      ],
      link: '/publik/pengawasan',
      cta: 'Pantau Hasil Audit'
    },
    {
      num: '03',
      icon: TrendingUp,
      title: 'Monitoring Program Kerja',
      desc: 'Agenda terintegrasi seluruh kegiatan BEM, HIMTI, HIMSISFO, dan DPM beserta jadwal dan status verifikasi proker.',
      badges: [
        { label: `${totalProkers} Kegiatan Terdata`, cls: 'bg-red-50 text-red-700 border-red-200/70' },
        { label: 'Linimasa Terpadu', cls: 'bg-slate-100 text-slate-700 border-slate-200/80' }
      ],
      link: '/publik/proker',
      cta: 'Lihat Kalender Proker'
    }
  ];

  const misiItems = [
    {
      num: '01',
      badgeCls: 'bg-red-50 text-red-600 border-red-200/70',
      title: 'Optimalisasi Tupoksi Internal',
      desc: 'Menjalankan fungsi legislasi, anggaran, dan pengawasan internal secara tertib, independen, dan profesional.'
    },
    {
      num: '02',
      badgeCls: 'bg-red-50 text-red-600 border-red-200/70',
      title: 'Pengawasan Objektif Ormawa',
      desc: 'Melaksanakan monitoring dan evaluasi berkala yang objektif terhadap kinerja BEM, HIMTI, dan HIMSISFO.'
    },
    {
      num: '03',
      badgeCls: 'bg-red-50 text-red-600 border-red-200/70',
      title: 'Penguatan Koordinasi & Komunikasi Ormawa',
      desc: 'Membangun forum komunikasi rutin dan alur koordinasi yang terbuka guna menyelaraskan agenda kerja serta mencegah tumpang-tindih kegiatan.'
    }
  ];

  return (
    <div className="space-y-16 sm:space-y-24 py-2 sm:py-6">
      
      {/* ── HERO SECTION ── */}
      <section className="relative pt-2 sm:pt-6 pb-4 sm:pb-8">
        
        {/* Subtle Ambient Radial Glow */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-0" aria-hidden="true">
          <div className="absolute -top-32 -right-16 w-96 h-96 bg-red-600/5 rounded-full blur-3xl" />
          <div className="absolute top-1/3 -left-28 w-96 h-96 bg-slate-900/5 rounded-full blur-3xl" />
        </div>

        {/* 2-Column Hero Layout */}
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Left Column: Headline, Descriptions, and Action Buttons */}
          <div className="lg:col-span-7 space-y-5 sm:space-y-6 text-center lg:text-left">
            
            {/* Top Pill Tag */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-50/90 border border-red-200/70 text-red-700 text-xs font-bold tracking-tight shadow-2xs">
              <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse" />
              <span>Portal Transparansi Publik 2026/2027</span>
            </div>

            <h1 className="text-2xl xs:text-3xl sm:text-4xl lg:text-[44px] xl:text-[48px] font-extrabold text-slate-900 leading-[1.15] sm:leading-[1.12] tracking-tight">
              <span className="block">Akselerasi Transparansi melalui</span>
              <span className="text-red-600 inline-block">
                Pengawasan &amp; Tata Kelola Ormawa
              </span>
            </h1>

            <p className="text-xs xs:text-sm sm:text-base text-slate-600 max-w-2xl mx-auto lg:mx-0 leading-relaxed font-normal">
              DPM FASILKOM UMB mengintegrasikan pengawasan kinerja, keterbukaan realisasi anggaran kemahasiswaan, dan penjaminan mutu program kerja untuk menghadirkan tata kelola ormawa yang akuntabel, inklusif, dan berdaya guna bagi mahasiswa.
            </p>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center lg:justify-start gap-3 sm:gap-4 pt-1 sm:pt-2 w-full">
              <Link
                to="/publik/dashboard"
                className="w-full sm:w-auto px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs xs:text-sm sm:text-[15px] shadow-lg shadow-red-600/20 hover:shadow-xl hover:shadow-red-600/30 hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center gap-2.5 group cursor-pointer min-h-[48px] sm:min-h-[50px]"
              >
                <span>Jelajahi Dashboard</span>
                <Compass className="w-4.5 h-4.5 group-hover:rotate-45 transition-transform duration-300" />
              </Link>

              <Link
                to="/publik/struktur"
                className="w-full sm:w-auto px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 hover:border-slate-800 text-slate-800 font-bold text-xs xs:text-sm sm:text-[15px] shadow-2xs hover:shadow-sm transition-all flex items-center justify-center gap-2.5 hover:-translate-y-0.5 cursor-pointer min-h-[48px] sm:min-h-[50px] group"
              >
                <span>Bagan Struktur DPM</span>
                <ArrowUpRight className="w-4.5 h-4.5 text-slate-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </Link>
            </div>

            {/* Trust and Feature Snapshot Row */}
            <div className="pt-2 sm:pt-4 flex flex-wrap items-center justify-center lg:justify-start gap-2 sm:gap-3 text-xs text-slate-500">
              <div className="flex items-center gap-1.5 bg-slate-100/80 px-2.5 py-1 rounded-lg border border-slate-200/60 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-red-600 shrink-0" />
                <span>4 Lembaga Diawasi</span>
              </div>
              <div className="flex items-center gap-1.5 bg-slate-100/80 px-2.5 py-1 rounded-lg border border-slate-200/60 font-semibold">
                <PieChart className="w-3.5 h-3.5 text-red-600 shrink-0" />
                <span>Keterbukaan Kas 100%</span>
              </div>
              <div className="flex items-center gap-1.5 bg-slate-100/80 px-2.5 py-1 rounded-lg border border-slate-200/60 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 text-red-600 shrink-0" />
                <span>Audit Kepatuhan H+14</span>
              </div>
            </div>

          </div>

          {/* Right Column: Visual Emblem & Safe Responsive Floating Badges */}
          <div className="lg:col-span-5 relative flex items-center justify-center pt-2 sm:pt-6 lg:pt-0">
            <div className="relative w-64 xs:w-72 sm:w-80 h-64 xs:h-72 sm:h-80 max-w-[calc(100vw-2.5rem)] mx-auto">
              
              {/* Soft Ambient Halo */}
              <div 
                className="absolute inset-0 rounded-full bg-gradient-to-tr from-red-600/15 via-red-200/30 to-transparent blur-2xl pointer-events-none"
                aria-hidden="true"
              />

              {/* Central Circle Emblem Container */}
              <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-white via-red-50/30 to-slate-50/90 border border-slate-200/90 flex items-center justify-center shadow-lg p-6 xs:p-8 sm:p-10">
                <img
                  src={logoDpm}
                  alt="Logo Resmi DPM FASILKOM UMB"
                  className="w-36 h-36 xs:w-44 xs:h-44 sm:w-48 sm:h-48 object-contain drop-shadow-md select-none"
                />
              </div>

              {/* Top-Right Floating Badge (Safe Mobile Bounds) */}
              <div className="absolute top-0 right-0 sm:-top-3 sm:-right-3 px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-2xl border border-slate-200/90 shadow-md flex items-center gap-2.5 z-20 bg-white/95 backdrop-blur-md">
                <div className="w-8 h-8 rounded-xl bg-red-50 text-red-600 border border-red-200/60 flex items-center justify-center shrink-0">
                  <Users2 className="w-4 h-4" />
                </div>
                <div className="text-left">
                  <span className="block text-xs sm:text-sm font-bold text-slate-900 leading-tight">
                    4 Ormawa
                  </span>
                  <span className="text-[9px] text-slate-500 uppercase font-semibold tracking-wider">
                    LEMBAGA DIAWASI
                  </span>
                </div>
              </div>

              {/* Bottom-Left Floating Badge (Safe Mobile Bounds) */}
              <div className="absolute bottom-0 left-0 sm:-bottom-3 sm:-left-3 px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-2xl border border-slate-200/90 shadow-md flex items-center gap-2.5 z-20 bg-white/95 backdrop-blur-md max-w-[calc(100vw-3.5rem)]">
                <div className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center shrink-0">
                  <Layers className="w-4 h-4" />
                </div>
                <div className="text-left min-w-0">
                  <span className="block text-xs sm:text-sm font-bold text-slate-900 leading-tight">
                    4 Pilar Tupoksi
                  </span>
                  <span className="text-[9px] text-slate-500 uppercase font-semibold tracking-wider block truncate">
                    LEGISLASI, AUDIT, ANGGARAN, PENGAWASAN
                  </span>
                </div>
              </div>
            </div>
          </div>

        </div>

        {/* ── 3 NUMBERED FEATURE CARDS (01, 02, 03) ── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6 mt-10 pt-4 sm:mt-16 sm:pt-6">
          {featureCards.map(({ num, icon: Icon, title, desc, badges, link, cta }) => (
            <div 
              key={num} 
              className="relative bg-white border border-slate-200/90 border-t-2 border-t-red-600 p-5 sm:p-6 rounded-2xl sm:rounded-3xl shadow-sm hover:shadow-xl hover:border-red-300 hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between group"
            >
              <div>
                <span className="absolute top-5 right-6 text-3xl sm:text-4xl font-black text-slate-200 select-none pointer-events-none tracking-tight group-hover:text-red-200 transition-colors" aria-hidden="true">
                  {num}
                </span>

                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-red-50 border border-red-100 flex items-center justify-center text-red-600 mb-4 group-hover:bg-red-600 group-hover:text-white transition-all duration-200 shadow-2xs">
                  <Icon className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>

                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 mb-2 group-hover:text-red-600 transition-colors">
                  {title}
                </h3>

                <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed mb-4">
                  {desc}
                </p>
              </div>

              <div>
                <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-4 pt-2">
                  {badges.map((b, i) => (
                    <span key={i} className={`inline-flex items-center px-2.5 py-1 rounded-md text-[10px] sm:text-[11px] font-bold border ${b.cls}`}>
                      {b.label}
                    </span>
                  ))}
                </div>

                <Link
                  to={link}
                  className="inline-flex items-center justify-between w-full pt-3 border-t border-slate-100 text-xs font-bold text-red-600 hover:text-red-700 group/cta transition-all"
                >
                  <span>{cta}</span>
                  <div className="w-6 h-6 rounded-full bg-red-50 flex items-center justify-center text-red-600 group-hover/cta:bg-red-600 group-hover/cta:text-white transition-all">
                    <ArrowRight className="w-3.5 h-3.5 group-hover/cta:translate-x-0.5 transition-transform" />
                  </div>
                </Link>
              </div>
            </div>
          ))}
        </div>

      </section>

      {/* ── PROFIL ORMAWA KBM FASILKOM UMB ── */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-2 border-b border-slate-200/80">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-red-600">
              Keluarga Besar Mahasiswa FASILKOM UMB
            </span>
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
              Organisasi Mahasiswa yang Diawasi
            </h2>
          </div>
          <p className="text-xs text-slate-500 max-w-md">
            Empat lembaga kemahasiswaan aktif di lingkungan Fakultas Ilmu Komputer Universitas Mercu Buana.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {ormawas.map((o) => {
            const oProkers = prokers.filter(p => p.ormawaId === o.id);
            const oAudited = oProkers.filter(p => p.lpj?.auditScore);
            const oAvg = oAudited.length > 0
              ? Math.round(oAudited.reduce((acc, p) => acc + p.lpj.auditScore, 0) / oAudited.length)
              : null;
            const pct = o.paguAnggaran > 0 ? Math.round((o.serapanAnggaran / o.paguAnggaran) * 100) : 0;
            const themeColor = ORMAWA_THEME_COLORS[o.id] || o.color?.primary || '#DC2626';

            return (
              <div 
                key={o.id}
                className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-slate-200/80 shadow-soft hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-2xl bg-white border border-slate-200/90 p-1 flex items-center justify-center shadow-2xs">
                      <img src={o.logo} alt={o.name} className="w-full h-full object-contain" />
                    </div>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200/80">
                      {o.id === 'dpm' || o.type?.toLowerCase().includes('legislatif') ? 'Legislatif' : 'Eksekutif'}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-extrabold text-slate-900 text-sm leading-snug">
                      {o.name}
                    </h3>
                    <p className="text-xs font-bold mt-0.5" style={{ color: themeColor }}>
                      {o.shortName}
                    </p>
                  </div>

                  {o.description && (
                    <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {o.description}
                    </p>
                  )}
                </div>

                {/* Progress Bar Serapan Kas & Detail Metrik */}
                <div className="space-y-2.5 pt-3 border-t border-slate-100 text-xs">
                  <div>
                    <div className="flex items-center justify-between text-[11px] mb-1">
                      <span className="text-slate-500 font-medium">Realisasi Kas:</span>
                      <strong className="text-slate-900 font-bold">{pct}%</strong>
                    </div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full transition-all duration-500" 
                        style={{ width: `${Math.min(pct, 100)}%`, backgroundColor: themeColor }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-slate-600 text-[11px]">
                    <span>Program Kerja:</span>
                    <strong className="text-slate-900 font-bold">{oProkers.length} Kegiatan</strong>
                  </div>
                  
                  <div className="flex items-center justify-between text-slate-600 text-[11px]">
                    <span>Dana Terserap:</span>
                    <strong className="text-slate-900 font-bold">{formatRupiah(o.serapanAnggaran)}</strong>
                  </div>

                  <div className="flex items-center justify-between text-slate-600 text-[11px]">
                    <span>Indeks Audit:</span>
                    <span className="font-bold text-red-700 bg-red-50 border border-red-100 px-2 py-0.5 rounded-md">
                      {oAvg !== null ? `${oAvg}/100` : 'Belum Dinilai'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── VISI & MISI DPM FASILKOM ── */}
      <section className="bg-white rounded-2xl sm:rounded-3xl p-6 sm:p-10 lg:p-12 border border-slate-200/80 shadow-soft">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Left Column: Visi Utama */}
          <div className="lg:col-span-5 space-y-4 sm:space-y-6">
            <span className="inline-block text-xs font-bold uppercase tracking-wider text-red-600 bg-red-50 border border-red-200/60 px-3 py-1 rounded-full">
              Landasan Filosofis
            </span>
            
            <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 tracking-tight leading-snug">
              Visi Parlemen DPM FASILKOM UMB
            </h2>
          
            <div className="p-5 sm:p-6 rounded-2xl bg-red-50/50 border border-red-100 text-xs sm:text-sm text-slate-800 leading-relaxed font-medium shadow-2xs relative">
              <span className="block text-[11px] font-extrabold uppercase tracking-wider text-red-600 mb-2">
                Pernyataan Visi
              </span>
              "Mewujudkan DPM FASILKOM UMB yang berintegritas dan profesional dalam menjalankan tupoksi, untuk menjadi pilar pengawasan serta penjamin kinerja ormawa FASILKOM secara objektif."
            </div>
          </div>

          {/* Right Column: 3 Misi Utama */}
          <div className="lg:col-span-7 space-y-3.5">
            <div className="flex items-center justify-between pb-1">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Pilar Misi Parlemen
              </span>
              <span className="text-xs font-bold text-slate-400">
                3 Misi Utama
              </span>
            </div>
            
            {misiItems.map(({ num, badgeCls, title, desc }) => (
              <div 
                key={num} 
                className="p-4 sm:p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 flex items-start gap-3.5 sm:gap-4 hover:bg-slate-50 transition-all duration-150"
              >
                <div className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl ${badgeCls} flex items-center justify-center font-extrabold text-xs shrink-0 mt-0.5`}>
                  {num}
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-slate-900 text-xs sm:text-sm">
                    {title}
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {desc}
                  </p>
                </div>
              </div>
            ))}

          </div>
        </div>
      </section>

    </div>
  );
}
