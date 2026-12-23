import React from 'react';
import StrukturView from '@/components/pengurus/struktur/StrukturView';
import { useSeo } from '@/hooks/useSeo';

export default function PublicStrukturView() {
  useSeo({
    title: 'Struktur Organisasi & Matriks Peran | DPM Fasilkom Universitas Mercu Buana',
    description: 'Bagan infografis kepengurusan resmi Dewan Perwakilan Mahasiswa Fasilkom Universitas Mercu Buana beserta fungsi komisi dan tugas pokok.',
    path: '/publik/struktur'
  });

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Main Infographic Chart */}
      <StrukturView />
    </div>
  );
}
