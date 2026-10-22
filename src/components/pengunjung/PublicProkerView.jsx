import React, { useState } from 'react';
import ProkerContainerView from '@/components/pengurus/proker/ProkerContainerView';
import DetailProkerModal from '@/components/pengurus/proker/DetailProkerModal';
import ReviewProposalModal from '@/components/pengurus/proker/ReviewProposalModal';
import AuditLPJModal from '@/components/pengurus/audit/AuditLpjModal';
import { useSeo } from '@/hooks/useSeo';
import { TrendingUp } from 'lucide-react';

export default function PublicProkerView() {
  useSeo({
    title: 'Kalender & Linimasa Program Kerja Ormawa | DPM Fasilkom Universitas Mercu Buana',
    description: 'Daftar terpadu agenda dan program kerja ormawa Fasilkom Mercu Buana beserta linimasa pelaksanaan dan status berkas proposal.',
    path: '/publik/proker'
  });

  const [selectedProkerForDetail, setSelectedProkerForDetail] = useState(null);
  const [selectedProkerForReview, setSelectedProkerForReview] = useState(null);
  const [selectedProkerForAudit, setSelectedProkerForAudit] = useState(null);

  return (
    <div className="space-y-6">
      {/* Semantic Header Publik dengan Tag H1 untuk SEO */}
      <header className="bg-white rounded-3xl p-4 sm:p-6 border border-slate-200/80 shadow-soft">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center shrink-0 border border-red-200/60 shadow-2xs">
              <TrendingUp className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h1 className="text-base sm:text-xl font-extrabold text-slate-900 tracking-tight">
                Linimasa &amp; Monitoring Program Kerja Ormawa
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Agenda terpadu seluruh kegiatan kemahasiswaan BEM, HIMTI, HIMSISFO, dan DPM FASILKOM Universitas Mercu Buana.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Linimasa Terintegrasi
            </span>
          </div>
        </div>
      </header>

      {/* Main Proker Container View (Daftar & Riwayat Tab) */}
      <ProkerContainerView 
        onOpenAddProker={undefined}
        onReviewProposal={(proker) => setSelectedProkerForReview(proker)}
        onOpenDetailProker={(proker) => setSelectedProkerForDetail(proker)}
        onAuditLPJ={(proker) => setSelectedProkerForAudit(proker)}
        onPrintDoc={() => {}}
      />

      {/* Detail Proker Modal (Read-Only) */}
      {!!selectedProkerForDetail && (
        <DetailProkerModal 
          isOpen={!!selectedProkerForDetail} 
          onClose={() => setSelectedProkerForDetail(null)}
          proker={selectedProkerForDetail}
          onAuditLPJ={(proker) => {
            setSelectedProkerForDetail(null);
            setSelectedProkerForAudit(proker);
          }}
          onReviewProposal={(proker) => {
            setSelectedProkerForDetail(null);
            setSelectedProkerForReview(proker);
          }}
          onPrintRundown={() => {}}
        />
      )}

      {/* Review Proposal Modal (Read-Only) */}
      {!!selectedProkerForReview && (
        <ReviewProposalModal 
          isOpen={!!selectedProkerForReview} 
          onClose={() => setSelectedProkerForReview(null)}
          proker={selectedProkerForReview}
        />
      )}

      {/* Audit LPJ Modal (Read-Only) */}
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
