import React from 'react';
import StrukturView from '@/components/pengurus/struktur/StrukturView';
import { useSeo } from '@/hooks/useSeo';
import { Users2 } from 'lucide-react';

export default function PublicStrukturView() {
  useSeo({
    title: 'Struktur Organisasi & Matriks Peran | DPM Fasilkom Universitas Mercu Buana',
    description: 'Bagan infografis kepengurusan resmi Dewan Perwakilan Mahasiswa Fasilkom Universitas Mercu Buana beserta fungsi komisi dan tugas pokok.',
    path: '/publik/struktur'
  });

  return (
    <div className="space-y-6">
      {/* Semantic Header Publik dengan Tag H1 untuk SEO */}
      <header className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-soft">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center shrink-0 border border-red-200/60 shadow-2xs">
              <Users2 className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h1 className="text-base sm:text-xl font-extrabold text-slate-900 tracking-tight">
                Struktur Organisasi &amp; Matriks Peran DPM
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Bagan infografis kepengurusan resmi Dewan Perwakilan Mahasiswa FASILKOM Universitas Mercu Buana periode berjalan.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200/70">
              <span className="w-2 h-2 rounded-full bg-red-600" />
              Bagan Resmi Kepengurusan
            </span>
          </div>
        </div>
      </header>

      {/* Main Infographic Chart & Role Matrix */}
      <StrukturView />
    </div>
  );
}
