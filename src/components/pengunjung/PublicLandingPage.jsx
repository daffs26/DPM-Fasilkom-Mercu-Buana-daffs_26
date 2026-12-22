import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '@/store/useStore';
import { useShallow } from 'zustand/react/shallow';
import { 
  Layers, 
  ArrowRight, 
  TrendingUp, 
  Search
} from 'lucide-react';
import { formatRupiah } from '@/utils/formatters';
import { getAuditPercent } from '@/utils/auditScoring';
import { useSeo } from '@/hooks/useSeo';

const HERO_VIDEO_MP4 = 'https://portal.mercubuana.ac.id/themes/static/videos/campus.mp4';

export default function PublicLandingPage() {
  useSeo({
    title: 'Portal Informasi & Pengawasan Ormawa | DPM Fasilkom Universitas Mercu Buana',
    description: 'Portal resmi Dewan Perwakilan Mahasiswa Fasilkom Universitas Mercu Buana untuk monitoring anggaran, hasil pengawasan ormawa, dan agenda program kerja.',
    path: '/'
  });

  const { ormawas = [], prokers = [] } = useStore(useShallow(state => ({
    ormawas: state.ormawas,
    prokers: state.prokers
  })));

  const [videoFailed, setVideoFailed] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const videoRef = useRef(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || videoFailed) return;
    // Pastikan muted diset di DOM agar autoplay berjalan konsisten di semua browser
    el.defaultMuted = true;
    el.muted = true;
    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Fallback diam ke poster jika browser memblokir autoplay
      });
    }
  }, [videoFailed]);

  // Live Metrics
  const totalProkers = prokers.length;
  const totalSerapan = ormawas.reduce((acc, o) => acc + (o.serapanAnggaran || 0), 0);

  const featureCards = [
    {
      num: '01',
      icon: Search,
      title: 'Anggaran & Realisasi Ormawa',
      desc: 'Pantau alokasi pagu dan realisasi dana kemahasiswaan setiap ormawa secara terbuka tanpa batasan akses login.',
      badges: [
        { label: `${formatRupiah(totalSerapan)} Terpakai`, cls: 'bg-red-50/90 text-red-700 border-red-200/70' },
        { label: 'Pagu Terdata', cls: 'bg-slate-100/90 text-slate-700 border-slate-200/80' }
      ],
      link: '/publik/dashboard',
      cta: 'Buka Dashboard Anggaran'
    },
    {
      num: '02',
      icon: Layers,
      title: 'Pengawasan & Audit LPJ',
      desc: 'Ringkasan hasil evaluasi LPJ, matriks skor audit ormawa, dan catatan kepatuhan regulasi oleh Komisi Pengawasan.',
      badges: [
        { label: 'Audit Kepatuhan', cls: 'bg-slate-100 text-slate-800 border-slate-200/80' },
        { label: 'Skor Terukur', cls: 'bg-slate-100/90 text-slate-700 border-slate-200/80' }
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
        { label: `${totalProkers} Kegiatan Terdata`, cls: 'bg-red-50/90 text-red-700 border-red-200/70' },
        { label: 'Linimasa Terpadu', cls: 'bg-slate-100/90 text-slate-700 border-slate-200/80' }
      ],
      link: '/publik/proker',
      cta: 'Lihat Kalender Proker'
    }
  ];

  const misiItems = [
    {
      num: '01',
      badgeCls: 'bg-red-50 text-red-600 border-red-200/60',
      hoverCls: 'hover:border-red-200',
      title: 'Optimalisasi Tupoksi Internal',
      desc: 'Menjalankan fungsi legislasi, anggaran, dan pengawasan internal secara tertib, independen, dan profesional.'
    },
    {
      num: '02',
      badgeCls: 'bg-red-50 text-red-600 border-red-200/60',
      hoverCls: 'hover:border-slate-300',
      title: 'Pengawasan Ormawa',
      desc: 'Melaksanakan monitoring dan evaluasi berkala yang objektif terhadap kinerja BEM, HIMTI, dan HIMSISFO.'
    },
    {
      num: '03',
      badgeCls: 'bg-red-50 text-red-600 border-red-200/60',
      hoverCls: 'hover:border-red-200',
      title: 'Penguatan Koordinasi & Komunikasi Ormawa',
      desc: 'Membangun forum komunikasi rutin dan alur koordinasi yang terbuka guna menyelaraskan agenda kerja serta mencegah tumpang-tindih kegiatan.'
    }
  ];

  return (
    <div className="w-full">
      
      {/* ── HERO SECTION: FULL-BLEED CAMPUS VIDEO (BOTTOM-LEFT EDITORIAL) ── */}
      <section className="relative w-full min-h-[430px] sm:min-h-[600px] lg:min-h-[calc(100dvh-4.5rem)] lg:max-h-[820px] bg-slate-950 overflow-hidden flex flex-col justify-end">
        {/* Video Latar Kampus + Color Grading Teal & Orange */}
        {!videoFailed && (
          <video
            ref={videoRef}
            src={HERO_VIDEO_MP4}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            aria-hidden="true"
            onCanPlay={() => setVideoReady(true)}
            onPlaying={() => setVideoReady(true)}
            onError={() => setVideoFailed(true)}
            className={`absolute inset-0 w-full h-full object-cover object-center scale-[1.01] brightness-[1.02] contrast-[1.18] saturate-[1.18] sepia-[0.14] hue-rotate-[-10deg] transition-opacity duration-700 ${
              videoReady ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}

        {/* Split-Tone Teal & Orange (ProRAW Color Graded Look) */}
        <div
          className="absolute inset-0 bg-gradient-to-tr from-teal-900/25 via-transparent to-orange-300/18 mix-blend-soft-light pointer-events-none"
          aria-hidden="true"
        />

        {/* Scrim Bawah & Sisi Kiri (membiarkan area atas-kanan video tetap terbuka) */}
        <div
          className="absolute inset-x-0 bottom-0 h-[70%] bg-gradient-to-t from-slate-950/90 via-teal-950/42 to-transparent pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-slate-950/65 via-slate-950/20 to-transparent pointer-events-none hidden sm:block"
          aria-hidden="true"
        />

        {/* Blok Konten Kiri Bawah Sejajar Grid Navbar */}
        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-9 sm:pt-20 sm:pb-24 lg:pb-28 xl:pb-32">
          <div className="max-w-2xl space-y-3 sm:space-y-5 text-left">
            <p className="text-[10.5px] sm:text-xs font-bold uppercase tracking-[0.2em] text-white/80">
              DPM Fasilkom · UMB
            </p>

            <h1 className="text-[clamp(1.6rem,4vw,3.5rem)] font-extrabold text-white tracking-[-0.035em] leading-[1.08] sm:leading-[1.06] drop-shadow-[0_2px_16px_rgba(2,6,23,0.4)]">
              <span className="block">Pengawasan &amp; Tata Kelola</span>
              <span className="block mt-0.5 text-white/95">Ormawa Fasilkom UMB.</span>
            </h1>

            <p className="text-[13px] sm:text-[15.5px] text-slate-200/95 leading-relaxed font-normal max-w-[46ch] drop-shadow-[0_1px_8px_rgba(2,6,23,0.45)]">
              Portal resmi Dewan Perwakilan Mahasiswa Fakultas Ilmu Komputer Universitas Mercu Buana untuk monitoring anggaran, evaluasi kinerja, dan agenda program kerja.
            </p>

            <div className="grid grid-cols-2 sm:flex sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1.5 sm:pt-2">
              <Link
                to="/publik/dashboard"
                className="whitespace-nowrap min-h-[44px] sm:min-h-[48px] px-3 sm:px-7 py-2.5 sm:py-3 rounded-full bg-white hover:bg-slate-100 text-slate-950 font-bold text-xs sm:text-sm shadow-lg shadow-slate-950/30 transition-all flex items-center justify-center cursor-pointer active:scale-[0.98]"
              >
                Jelajahi Dashboard
              </Link>

              <Link
                to="/publik/proker"
                className="whitespace-nowrap min-h-[44px] sm:min-h-[48px] px-3 sm:px-7 py-2.5 sm:py-3 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/50 text-white font-semibold text-xs sm:text-sm transition-all flex items-center justify-center cursor-pointer active:scale-[0.98]"
              >
                <span className="sm:hidden">Program Kerja Ormawa</span>
                <span className="hidden sm:inline">Program Kerja Ormawa Fasilkom</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── KONTEN DI BAWAH HERO ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-20 space-y-10 sm:space-y-24">
        {/* ── 3 NUMBERED CARDS (01, 02, 03) ──── */}
        <section>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6">
          {featureCards.map(({ num, icon: Icon, title, desc, badges, link, cta }) => (
            <Link
              key={num}
              to={link}
              className="relative overflow-hidden bg-white border border-slate-200/90 md:border-t-2 md:border-t-red-600 p-4 md:p-7 rounded-2xl shadow-sm md:shadow-lg shadow-slate-900/5 hover:shadow-md md:hover:shadow-2xl hover:border-red-300 md:hover:-translate-y-2 transition-all duration-300 h-full flex flex-col group active:scale-[0.99] md:active:scale-100"
            >
              {/* Nomor besar desktop */}
              <span className="hidden md:block absolute top-5 right-6 text-4xl font-extrabold text-red-600 select-none pointer-events-none tracking-tight" aria-hidden="true">
                {num}
              </span>

              {/* Baris Atas: Horizontal ringkas di mobile, bertumpuk di desktop */}
              <div className="flex items-center gap-3 md:block">
                <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center text-red-600 shrink-0 md:mb-4 group-hover:scale-105 group-hover:bg-red-600 group-hover:text-white transition-all duration-300 shadow-2xs md:shadow-sm">
                  <Icon className="w-5 h-5 md:w-6 md:h-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <span className="md:hidden text-[10px] font-extrabold text-red-600 tracking-wider tabular-nums block leading-none mb-0.5">
                    {num}
                  </span>
                  <h3 className="text-[13.5px] md:text-base font-bold text-slate-900 leading-snug md:mb-2 group-hover:text-red-600 transition-colors">
                    {title}
                  </h3>
                </div>
                <div className="md:hidden w-8 h-8 rounded-full bg-red-50 flex items-center justify-center text-red-600 shrink-0 group-hover:bg-red-600 group-hover:text-white transition-colors">
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>

              <p className="text-xs md:text-sm text-slate-600 md:text-slate-700 leading-relaxed mt-2.5 md:mt-0 mb-3 md:mb-4">
                {desc}
              </p>

              <div className="flex flex-wrap gap-1.5 md:gap-2 md:mb-5 mt-auto md:pt-3">
                {badges.map((b, i) => (
                  <span key={i} className={`inline-flex items-center px-2 md:px-2.5 py-0.5 md:py-1 rounded-md text-[10.5px] md:text-[11px] font-semibold border ${b.cls}`}>
                    {b.label}
                  </span>
                ))}
              </div>

              <div className="hidden md:flex items-center justify-between w-full pt-3 border-t border-slate-100 text-xs font-bold text-red-600 group-hover:text-red-700 transition-all duration-200">
                <span>{cta}</span>
                <div className="w-6 h-6 rounded-full bg-red-50 flex items-center justify-center text-red-600 group-hover:bg-red-600 group-hover:text-white transition-all duration-200">
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform duration-200" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── PROFIL ORMAWA FASILKOM UMB ─────────────────────────── */}
      <section className="space-y-4 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1.5 sm:gap-3">
          <div>
            <span className="text-[10.5px] sm:text-xs font-bold uppercase tracking-wider text-slate-400">
              Keluarga Besar Mahasiswa FASILKOM UMB
            </span>
            <h2 className="text-xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-0.5 sm:mt-1">
              Organisasi Mahasiswa yang Diawasi
            </h2>
          </div>
          <p className="text-[11.5px] sm:text-xs text-slate-500 max-w-sm leading-relaxed">
            Empat lembaga kemahasiswaan aktif di lingkungan Fakultas Ilmu Komputer Universitas Mercu Buana.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          {ormawas.map((o) => {
            const oProkers = prokers.filter(p => p.ormawaId === o.id);
            const oScores = oProkers.map(p => getAuditPercent(p)).filter(s => s !== null);
            const oAvg = oScores.length > 0
              ? Math.round(oScores.reduce((acc, s) => acc + s, 0) / oScores.length)
              : null;
            const pct = o.paguAnggaran > 0 ? Math.round((o.serapanAnggaran / o.paguAnggaran) * 100) : 0;
            const isLegislatif = o.id === 'dpm' || o.type?.toLowerCase().includes('legislatif');

            return (
              <div 
                key={o.id}
                className="bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 border border-slate-200/80 shadow-soft flex flex-col justify-between sm:space-y-4"
              >
                <div className="space-y-2.5 sm:space-y-3">
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-white border border-slate-200 p-1 flex items-center justify-center shadow-2xs shrink-0">
                      <img src={o.logo} alt={o.name} loading="lazy" decoding="async" className="w-full h-full object-contain" />
                    </div>
                    <span className="text-[9.5px] sm:text-[11px] font-bold px-2 sm:px-2.5 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200/70 whitespace-nowrap">
                      <span className="sm:hidden">{isLegislatif ? 'Legislatif' : 'Eksekutif'}</span>
                      <span className="hidden sm:inline">{isLegislatif ? 'Lembaga Legislatif' : 'Lembaga Eksekutif'}</span>
                    </span>
                  </div>

                  <div className="min-w-0">
                    <h3 className="font-extrabold text-slate-900 text-xs sm:text-sm leading-snug truncate sm:whitespace-normal">
                      <span className="sm:hidden">{o.shortName}</span>
                      <span className="hidden sm:inline">{o.name}</span>
                    </h3>
                    <p className="text-[10.5px] sm:text-xs text-slate-500 sm:text-red-600 font-medium sm:font-bold mt-0.5 truncate">
                      <span className="sm:hidden">{o.name}</span>
                      <span className="hidden sm:inline">{o.shortName}</span>
                    </p>
                  </div>

                  {o.description && (
                    <p className="hidden sm:block text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {o.description}
                    </p>
                  )}
                </div>

                {/* Metrik Desktop (Lengkap) */}
                <div className="hidden sm:block space-y-2 pt-3 border-t border-slate-100 text-xs">
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Program Kerja:</span>
                    <strong className="text-slate-900 font-bold">{oProkers.length} Kegiatan</strong>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Alokasi Anggaran:</span>
                    <strong className="text-slate-900 font-bold">{formatRupiah(o.paguAnggaran || 0)}</strong>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Realisasi Dana:</span>
                    <strong className="text-slate-900 font-bold">{pct}% ({formatRupiah(o.serapanAnggaran || 0)})</strong>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Indeks Audit:</span>
                    <span className="font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded-md">
                      {oAvg !== null ? `${oAvg}/100` : 'Belum Dinilai'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── VISI & MISI DPM FASILKOM ───────────────────────────── */}
      <section className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-10 lg:p-12 border border-slate-200/80 shadow-soft">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-start">
          
          {/* Kolom Kiri: Visi Utama */}
          <div className="lg:col-span-5 space-y-3 sm:space-y-6 lg:space-y-10">
            <span className="inline-block text-[10.5px] sm:text-xs font-bold uppercase tracking-wider text-red-600 bg-red-50 border border-red-200/60 px-2.5 sm:px-3 py-1 rounded-full">
              Landasan Filosofis
            </span>
            <h2 className="text-xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-snug">
              Visi &amp; Misi DPM FASILKOM UMB
            </h2>
          
            <div className="p-3.5 sm:p-6 rounded-xl sm:rounded-2xl bg-red-50/60 border border-red-100 text-xs sm:text-sm text-slate-800 leading-relaxed font-medium shadow-2xs">
              <span className="block text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider text-red-600 mb-1 sm:mb-2">
                Visi
              </span>
              "Mewujudkan DPM FASILKOM UMB yang berintegritas dan profesional dalam menjalankan tupoksi, untuk menjadi pilar pengawasan serta penjamin kinerja ormawa FASILKOM secara objektif."
            </div>
          </div>

          {/* Kolom Kanan: 3 Misi Utama */}
          <div className="lg:col-span-7 space-y-2.5 sm:space-y-3.5">
            <div className="flex items-center justify-between pb-0.5 sm:pb-1">
              <span className="text-[10.5px] sm:text-xs font-bold uppercase tracking-wider text-slate-400">
                Pilar Misi Parlemen
              </span>
              <span className="text-[10.5px] sm:text-xs font-semibold text-slate-400">
                3 Misi Utama
              </span>
            </div>
            
            {misiItems.map(({ num, badgeCls, hoverCls, title, desc }) => (
              <div 
                key={num} 
                className={`p-3.5 sm:p-5 rounded-xl sm:rounded-2xl bg-slate-50/80 border border-slate-200/80 flex items-start gap-3 sm:gap-4 ${hoverCls} hover:bg-slate-50 transition-all duration-200`}
              >
                <div className={`w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl border ${badgeCls} flex items-center justify-center font-extrabold text-[11px] sm:text-xs shrink-0 mt-0.5 tabular-nums`}>
                  {num}
                </div>
                <div className="space-y-0.5 sm:space-y-1 min-w-0">
                  <h4 className="font-bold text-slate-900 text-[13px] sm:text-base leading-snug">
                    {title}
                  </h4>
                  <p className="text-[11.5px] sm:text-[13px] text-slate-600 leading-relaxed">
                    {desc}
                  </p>
                </div>
              </div>
            ))}

          </div>
        </div>
      </section>
      </div>

    </div>
  );
}
