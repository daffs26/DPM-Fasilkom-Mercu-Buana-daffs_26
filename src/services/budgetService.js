import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';

/**
 * Mapper: Mengubah baris transaksi kas PostgreSQL Supabase ke model camelCase frontend
 */
export function mapSupabaseToTx(row) {
  if (!row) return null;
  const isPemasukan = row.type === 'pemasukan';
  return {
    id: row.id,
    ormawaId: row.ormawa_id,
    periodId: row.period_id || '2025/2026',
    prokerId: row.proker_id || null,
    type: isPemasukan ? 'pemasukan' : 'operasional',
    txMode: row.type || 'pengeluaran',
    category: 'Dana Kemahasiswaan Fakultas',
    title: row.keterangan || (isPemasukan ? 'Pemasukan Kas' : 'Pencairan Anggaran Kegiatan'),
    nominal: Number(row.nominal) || 0,
    date: row.tanggal,
    pic: row.created_by || 'Sistem',
    receiptNumber: `KW-${row.id ? row.id.slice(0, 8).toUpperCase() : '000000'}`,
    receiptPhoto: row.receipt_url || null,
    receiptPhotoName: row.receipt_url ? 'Kwitansi_Resmi.pdf' : null,
    notes: row.keterangan || '',
    status: 'completed'
  };
}

/**
 * Mapper: Mengubah model transaksi frontend ke schema PostgreSQL budget_transactions
 */
export function mapTxToSupabase(txData, createdBy) {
  if (!txData) return null;
  const isPemasukan = txData.txMode === 'pemasukan' || txData.type === 'pemasukan';
  return {
    id: txData.id,
    ormawa_id: txData.ormawaId,
    period_id: txData.periodId || '2025/2026',
    proker_id: txData.prokerId || null,
    type: isPemasukan ? 'pemasukan' : 'pengeluaran',
    nominal: Number(txData.nominal) || 0,
    keterangan: txData.title || txData.keterangan || (isPemasukan ? 'Pemasukan Kas' : 'Pengeluaran Kas'),
    tanggal: txData.date || txData.tanggal || new Date().toISOString().split('T')[0],
    receipt_url: txData.receiptPhoto || txData.receiptUrl || null,
    created_by: createdBy || txData.pic || 'Sistem'
  };
}

export const budgetService = {
  /**
   * Mengambil daftar ormawa beserta pagu dan serapan anggaran
   */
  async getOrmawaBudget() {
    if (!isSupabaseConfigured) return [];

    const { data, error } = await supabase
      .from('ormawa')
      .select('*')
      .order('id', { ascending: true });

    if (error) {
      console.error('[budgetService] Gagal memuat anggaran ormawa:', error);
      throw error;
    }
    return data || [];
  },

  /**
   * DPM memperbarui pagu alokasi anggaran ormawa
   */
  async updatePagu(ormawaId, newPagu) {
    if (!isSupabaseConfigured) return { success: false, fallback: true };

    const { data, error } = await supabase
      .from('ormawa')
      .update({ pagu_anggaran: Number(newPagu) })
      .eq('id', ormawaId)
      .select()
      .single();

    if (error) {
      console.error('[budgetService] Gagal update pagu:', error);
      return { success: false, message: error.message };
    }
    return { success: true, ormawa: data };
  },

  /**
   * Mengambil transaksi keuangan ormawa dalam format camelCase
   */
  async getTransactions({ periodId, ormawaId } = {}) {
    if (!isSupabaseConfigured) return [];

    let query = supabase
      .from('budget_transactions')
      .select('*, proker:proker_id(title)')
      .order('tanggal', { ascending: false });

    if (periodId && periodId !== 'all') {
      query = query.eq('period_id', periodId);
    }
    if (ormawaId && ormawaId !== 'all') {
      query = query.eq('ormawa_id', ormawaId);
    }

    const { data, error } = await query;
    if (error) {
      console.error('[budgetService] Gagal memuat transaksi:', error);
      throw error;
    }
    return (data || []).map(mapSupabaseToTx);
  },

  /**
   * Menambahkan transaksi kas baru ke Supabase dan mengupdate akumulasi serapan
   */
  async addTransaction(txData, createdBy) {
    if (!isSupabaseConfigured) return { success: false, fallback: true };

    const payload = mapTxToSupabase(txData, createdBy);

    const { data: newTx, error: txError } = await supabase
      .from('budget_transactions')
      .insert(payload)
      .select()
      .single();

    if (txError) {
      console.error('[budgetService] Gagal insert transaksi ke Supabase:', txError);
      return { success: false, message: txError.message };
    }

    // Jika pengeluaran, hitung ulang dan update serapan ormawa
    if (payload.type === 'pengeluaran') {
      try {
        const { data: allExpenses } = await supabase
          .from('budget_transactions')
          .select('nominal')
          .eq('ormawa_id', payload.ormawa_id)
          .eq('period_id', payload.period_id)
          .eq('type', 'pengeluaran');

        const totalSerapan = (allExpenses || []).reduce((acc, curr) => acc + Number(curr.nominal), 0);

        await supabase
          .from('ormawa')
          .update({ serapan_anggaran: totalSerapan })
          .eq('id', payload.ormawa_id);
      } catch (calcErr) {
        console.warn('[budgetService] Error sinkronisasi serapan anggaran:', calcErr);
      }
    }

    return { success: true, transaction: mapSupabaseToTx(newTx) };
  },

  /**
   * Menghapus transaksi kas dari Supabase
   */
  async deleteTransaction(id) {
    if (!isSupabaseConfigured || !id) return { success: false, fallback: true };

    const { error } = await supabase
      .from('budget_transactions')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('[budgetService] Gagal menghapus transaksi:', error);
      return { success: false, message: error.message };
    }

    return { success: true };
  }
};
