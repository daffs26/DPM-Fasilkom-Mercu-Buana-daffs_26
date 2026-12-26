import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';

/**
 * Mapper: Mengubah format PostgreSQL (snake_case) dari Supabase ke model camelCase frontend
 */
export function mapSupabaseToProker(row) {
  if (!row) return null;
  const proposal = row.proposal_data || {};
  const lpj = row.lpj_data || {};
  const inspection = row.inspection_data || null;
  const otherDocs = Array.isArray(row.other_docs) ? row.other_docs : [];

  return {
    id: row.id,
    ormawaId: row.ormawa_id,
    periodId: row.period_id || '2025/2026',
    createdBy: row.created_by || 'Sistem',
    creatorRole: row.creator_role || 'ketua',
    creatorOrmawaId: row.ormawa_id,
    title: row.title,
    divisi: row.divisi || 'Umum',
    pic: row.pic || '-',
    picContact: row.pic_contact || '-',
    startDate: row.start_date,
    endDate: row.end_date || row.start_date,
    eventDates: Array.isArray(row.event_dates) ? row.event_dates : null,
    location: row.location || 'Kampus Meruya UMB',
    targetAudience: row.target_audience || '',
    targetPeserta: Number(row.target_peserta) || 0,
    realisasiPeserta: Number(lpj.realisasiPeserta) || 0,
    rab: Number(row.rab) || 0,
    realisasiDana: Number(lpj.realisasiDana) || 0,
    description: row.description || '',
    tujuan: proposal.tujuan || null,
    kepanitiaan: proposal.kepanitiaan || null,
    rundown: proposal.rundown || null,
    rabBreakdown: proposal.rabBreakdown || null,
    funding: proposal.funding || null,
    documentation: Array.isArray(proposal.documentation) ? proposal.documentation : [],
    status: row.status || 'draft',
    proposal: {
      fileName: proposal.fileName || null,
      fileSize: proposal.fileSize || null,
      fileUrl: proposal.fileUrl || null,
      filePath: proposal.filePath || null,
      uploadDate: proposal.uploadDate || null,
      reviewStatus: proposal.reviewStatus || 'pending',
      isDadakan: Boolean(proposal.isDadakan),
      revisionItems: Array.isArray(proposal.revisionItems) ? proposal.revisionItems : [],
      notes: Array.isArray(proposal.notes) ? proposal.notes : [],
      approvedBy: proposal.approvedBy || null
    },
    inspection: inspection && Object.keys(inspection).length > 0 ? inspection : null,
    lpj: {
      fileName: lpj.fileName || null,
      fileSize: lpj.fileSize || null,
      fileUrl: lpj.fileUrl || null,
      filePath: lpj.filePath || null,
      uploadDate: lpj.uploadDate || null,
      deadlineDate: lpj.deadlineDate || null,
      auditScore: lpj.auditScore ?? null,
      reviewStatus: lpj.reviewStatus || null,
      auditDetails: lpj.auditDetails || null,
      notes: Array.isArray(lpj.notes) ? lpj.notes : [],
      realisasiDana: Number(lpj.realisasiDana) || 0,
      realisasiPeserta: Number(lpj.realisasiPeserta) || 0
    },
    otherDocs
  };
}

/**
 * Mapper: Mengubah format frontend (camelCase) ke format kolom Supabase (snake_case)
 */
export function mapProkerToSupabase(proker, createdBy) {
  if (!proker) return null;
  return {
    id: proker.id,
    ormawa_id: proker.ormawaId,
    period_id: proker.periodId || '2025/2026',
    created_by: createdBy || proker.createdBy || 'Sistem',
    title: proker.title,
    divisi: proker.divisi || 'Umum',
    pic: proker.pic || '-',
    pic_contact: proker.picContact || '-',
    start_date: proker.startDate,
    end_date: proker.endDate || proker.startDate,
    event_dates: Array.isArray(proker.eventDates) && proker.eventDates.length > 0 ? proker.eventDates : null,
    location: proker.location || 'Kampus Meruya UMB',
    target_audience: proker.targetAudience || '',
    target_peserta: Number(proker.targetPeserta) || 0,
    rab: Number(proker.rab) || 0,
    description: proker.description || '',
    status: proker.status || 'draft',
    proposal_data: {
      ...(proker.proposal || {}),
      ...(proker.tujuan !== undefined ? { tujuan: proker.tujuan } : {}),
      ...(proker.kepanitiaan !== undefined ? { kepanitiaan: proker.kepanitiaan } : {}),
      ...(proker.rundown !== undefined ? { rundown: proker.rundown } : {}),
      ...(proker.rabBreakdown !== undefined ? { rabBreakdown: proker.rabBreakdown } : {}),
      ...(proker.funding !== undefined ? { funding: proker.funding } : {}),
      ...(proker.documentation !== undefined ? { documentation: proker.documentation } : {})
    },
    inspection_data: proker.inspection || {},
    lpj_data: {
      ...(proker.lpj || {}),
      realisasiDana: proker.realisasiDana ?? proker.lpj?.realisasiDana ?? 0,
      realisasiPeserta: proker.realisasiPeserta ?? proker.lpj?.realisasiPeserta ?? 0
    },
    other_docs: Array.isArray(proker.otherDocs) ? proker.otherDocs : []
  };
}

export const prokerService = {
  /**
   * Mengambil daftar proker berdasarkan periode dan filter ormawa
   */
  async getProkers({ periodId, ormawaId } = {}) {
    if (!isSupabaseConfigured) return [];

    let query = supabase
      .from('proker')
      .select('*, ormawa:ormawa_id(*)')
      .order('start_date', { ascending: true });

    if (periodId && periodId !== 'all') {
      query = query.eq('period_id', periodId);
    }

    if (ormawaId && ormawaId !== 'all') {
      query = query.eq('ormawa_id', ormawaId);
    }

    const { data, error } = await query;
    if (error) {
      console.error('[prokerService] Gagal memuat proker:', error);
      throw error;
    }
    return (data || []).map(mapSupabaseToProker);
  },

  /**
   * Mengambil detail satu proker
   */
  async getProkerById(id) {
    if (!isSupabaseConfigured) return null;

    const { data, error } = await supabase
      .from('proker')
      .select('*, ormawa:ormawa_id(*)')
      .eq('id', id)
      .single();

    if (error) {
      console.error('[prokerService] Gagal memuat detail proker:', error);
      return null;
    }
    return mapSupabaseToProker(data);
  },

  /**
   * Menambahkan proker baru ke Supabase
   */
  async createProker(prokerData, createdBy) {
    if (!isSupabaseConfigured) return { success: false, fallback: true };

    const payload = mapProkerToSupabase(prokerData, createdBy);

    const { data, error } = await supabase
      .from('proker')
      .insert(payload)
      .select()
      .single();

    if (error) {
      console.error('[prokerService] Gagal membuat proker di Supabase:', error);
      return { success: false, message: error.message };
    }

    return { success: true, proker: mapSupabaseToProker(data) };
  },

  /**
   * Memperbarui informasi proker
   */
  async updateProker(id, updates) {
    if (!isSupabaseConfigured) return { success: false, fallback: true };

    const { data, error } = await supabase
      .from('proker')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('[prokerService] Gagal mengupdate proker:', error);
      return { success: false, message: error.message };
    }

    return { success: true, proker: mapSupabaseToProker(data) };
  },

  /**
   * Ormawa mengajukan Proposal (status -> proposal_pending)
   */
  async submitProposal(id, proposalPayload) {
    return this.updateProker(id, {
      status: 'proposal_pending',
      proposal_data: proposalPayload,
    });
  },

  /**
   * DPM mereview proposal (ACC atau Minta Revisi)
   */
  async reviewProposal(id, { status, revisionNotes, reviewerProfile }) {
    const existing = await this.getProkerById(id);
    const updatedProposalData = {
      ...(existing?.proposal || {}),
      reviewedAt: new Date().toISOString(),
      reviewedBy: reviewerProfile?.name || 'Auditor DPM',
      revisionNotes: revisionNotes || '',
      reviewStatus: status === 'proposal_approved' ? 'approved' : 'revisi'
    };

    return this.updateProker(id, {
      status, // 'proposal_approved' atau 'proposal_revisi'
      proposal_data: updatedProposalData,
    });
  },

  /**
   * DPM mengisi berita acara pengawasan Hari-H
   */
  async submitInspection(id, inspectionPayload) {
    return this.updateProker(id, {
      inspection_data: {
        ...inspectionPayload,
        inspectedAt: new Date().toISOString(),
      },
    });
  },

  /**
   * Ormawa mengunggah LPJ (status -> lpj_pending)
   */
  async submitLpj(id, lpjPayload) {
    return this.updateProker(id, {
      status: 'lpj_pending',
      lpj_data: {
        ...lpjPayload,
        submittedAt: new Date().toISOString(),
      },
    });
  },

  /**
   * DPM mengaudit LPJ dan memberikan skor serta predikat (status -> completed)
   */
  async auditLpj(id, auditPayload) {
    const existing = await this.getProkerById(id);
    const totalScore = auditPayload.totalScore ?? auditPayload.auditDetails?.totalScore ?? auditPayload.auditScore ?? null;
    const auditDetails = auditPayload.auditDetails || null;
    const updatedLpjData = {
      ...(existing?.lpj || {}),
      reviewStatus: 'approved',
      auditScore: totalScore,
      auditDetails,
      realisasiDana: auditPayload.realisasiDana ?? existing?.realisasiDana ?? 0,
      realisasiPeserta: auditPayload.realisasiPeserta ?? existing?.realisasiPeserta ?? 0,
      auditedAt: new Date().toISOString(),
    };

    return this.updateProker(id, {
      status: 'completed',
      lpj_data: updatedLpjData,
    });
  },

  /**
   * Ormawa mengajukan pembatalan / penghapusan proker
   */
  async requestDeletion(prokerId, ormawaId, alasan) {
    if (!isSupabaseConfigured) return { success: false, fallback: true };

    const { error: reqError } = await supabase
      .from('deletion_requests')
      .insert({
        proker_id: prokerId,
        ormawa_id: ormawaId,
        alasan,
      });

    if (reqError) {
      return { success: false, message: reqError.message };
    }

    return this.updateProker(prokerId, { status: 'deletion_pending' });
  },

  /**
   * DPM mengeksekusi penghapusan proker yang diajukan
   */
  async deleteProker(id) {
    if (!isSupabaseConfigured) return { success: false, fallback: true };

    const { error } = await supabase.from('proker').delete().eq('id', id);
    if (error) {
      console.error('[prokerService] Gagal menghapus proker:', error);
      return { success: false, message: error.message };
    }
    return { success: true };
  },
};
