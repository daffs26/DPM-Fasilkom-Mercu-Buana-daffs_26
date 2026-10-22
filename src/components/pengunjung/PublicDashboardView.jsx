import React, { useState } from 'react';
import DashboardView from '@/components/pengurus/dashboard/DashboardView';
import ReviewProposalModal from '@/components/pengurus/proker/ReviewProposalModal';
import AuditLPJModal from '@/components/pengurus/audit/AuditLpjModal';
import { useSeo } from '@/hooks/useSeo';
import { Search } from 'lucide-react';

export default function PublicDashboardView() {
  useSeo({
    title: 'Dashboard Transparansi Anggaran Kas Ormawa | DPM Fasilkom Universitas Mercu Buana',
    description: 'Pantau realisasi anggaran kas operasional, pagu dana kemahasiswaan, dan transparansi alokasi dana BEM, HIMTI, HIMSISFO, dan DPM Fasilkom UMB secara terbuka.',
    path: '/publik/dashboard'
  });

  const [selectedProkerForReview, setSelectedProkerForReview] = useState(null);
  const [selectedProkerForAudit, setSelectedProkerForAudit] = useState(null);

  return (
    <div className="space-y-6">
      {/* Semantic Header Publik dengan Tag H1 untuk SEO */}
      <header className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-soft">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center shrink-0 border border-red-200/60 shadow-2xs">
              <Search className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h1 className="text-base sm:text-xl font-extrabold text-slate-900 tracking-tight">
                Dashboard Transparansi Anggaran Kas Ormawa
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Monitoring realisasi anggaran kas dan rekapitulasi program kerja Fakultas Ilmu Komputer Universitas Mercu Buana.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Akses Publik Terbuka
            </span>
          </div>
        </div>
      </header>

      {/* Main Dashboard View Component */}
      <DashboardView 
        onOpenAddProker={() => {}}
        onReviewProposal={(proker) => setSelectedProkerForReview(proker)}
        onAuditLPJ={(proker) => setSelectedProkerForAudit(proker)}
      />

      {/* Read-Only Proposal & LPJ Modals */}
      {!!selectedProkerForReview && (
        <ReviewProposalModal 
          isOpen={!!selectedProkerForReview} 
          onClose={() => setSelectedProkerForReview(null)}
          proker={selectedProkerForReview}
        />
      )}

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
