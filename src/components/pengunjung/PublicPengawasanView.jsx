import React, { useState } from 'react';
import AuditView from '@/components/pengurus/audit/AuditView';
import AuditLPJModal from '@/components/pengurus/audit/AuditLpjModal';
import { useSeo } from '@/hooks/useSeo';
import { Layers } from 'lucide-react';

export default function PublicPengawasanView() {
  useSeo({
    title: 'Hasil Audit & Kepatuhan LPJ Ormawa | DPM Fasilkom Universitas Mercu Buana',
    description: 'Matriks evaluasi kepatuhan berkas LPJ, penilaian mutu kegiatan ormawa, dan catatan audit berkala Komisi Pengawasan DPM Fasilkom Universitas Mercu Buana.',
    path: '/publik/pengawasan'
  });

  const [selectedProkerForAudit, setSelectedProkerForAudit] = useState(null);

  return (
    <div className="space-y-6">
      {/* Semantic Header Publik dengan Tag H1 untuk SEO */}
      <header className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-soft">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center shrink-0 border border-red-200/60 shadow-2xs">
              <Layers className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h1 className="text-base sm:text-xl font-extrabold text-slate-900 tracking-tight">
                Hasil Audit &amp; Kepatuhan LPJ Ormawa
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Transparansi penilaian kinerja, evaluasi ketepatan waktu berkas LPJ, dan kepatuhan regulasi Ormawa Fasilkom UMB.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200/70">
              <span className="w-2 h-2 rounded-full bg-red-600" />
              Komisi Pengawasan DPM
            </span>
          </div>
        </div>
      </header>

      {/* Main Audit View Component */}
      <AuditView 
        onAuditLPJ={(proker) => setSelectedProkerForAudit(proker)}
        onPrintDoc={() => {}}
      />

      {/* Read-Only Audit Modal Viewer */}
      {!!selectedProkerForAudit && (
        <AuditLPJModal 
          isOpen={!!selectedProkerForAudit} 
          onClose={() => setSelectedProkerForAudit(null)}
          proker={selectedProkerForAudit}
        />
      )}
    </div>
  );
}
