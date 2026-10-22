import React, { useState } from 'react';
import ProkerContainerView from '@/components/pengurus/proker/ProkerContainerView';
import DetailProkerModal from '@/components/pengurus/proker/DetailProkerModal';
import ReviewProposalModal from '@/components/pengurus/proker/ReviewProposalModal';
import AuditLPJModal from '@/components/pengurus/audit/AuditLpjModal';

export default function PublicProkerView() {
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
