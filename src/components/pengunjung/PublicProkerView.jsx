import React, { useState } from 'react';
import ProkerContainerView from '@/components/pengurus/proker/ProkerContainerView';
import DetailProkerModal from '@/components/pengurus/proker/DetailProkerModal';
import ReviewProposalModal from '@/components/pengurus/proker/ReviewProposalModal';
import AuditLPJModal from '@/components/pengurus/audit/AuditLpjModal';
import { useSeo } from '@/hooks/useSeo';

export default function PublicProkerView() {
  useSeo({
    title: 'Kalender & Linimasa Program Kerja Ormawa | DPM Fasilkom Universitas Mercu Buana',
    description: 'Daftar terpadu agenda dan program kerja ormawa Fasilkom Mercu Buana beserta linimasa pelaksanaan dan status kegiatan.',
    path: '/publik/proker'
  });

  const [selectedProkerForDetail, setSelectedProkerForDetail] = useState(null);
  const [selectedProkerForReview, setSelectedProkerForReview] = useState(null);
  const [selectedProkerForAudit, setSelectedProkerForAudit] = useState(null);

  return (
    <div className="space-y-6">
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
