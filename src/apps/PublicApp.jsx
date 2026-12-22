import React, { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { useShallow } from 'zustand/react/shallow';
import { useStore } from '@/store/useStore';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import { GenericPageSkeleton } from '@/components/ui/skeleton';
import RouteErrorBoundary from '@/components/shared/RouteErrorBoundary';

const PublicLayout = lazy(() => import('@/components/pengunjung/PublicLayout'));
const PublicLandingPage = lazy(() => import('@/components/pengunjung/PublicLandingPage'));
const PublicDashboardView = lazy(() => import('@/components/pengunjung/PublicDashboardView'));
const PublicPengawasanView = lazy(() => import('@/components/pengunjung/PublicPengawasanView'));
const PublicProkerView = lazy(() => import('@/components/pengunjung/PublicProkerView'));
const PublicStrukturView = lazy(() => import('@/components/pengunjung/PublicStrukturView'));

export default function PublicApp() {
  const { syncOrmawas, syncProkers, syncBudgetTransactions } = useStore(
    useShallow((state) => ({
      syncOrmawas: state.syncOrmawas,
      syncProkers: state.syncProkers,
      syncBudgetTransactions: state.syncBudgetTransactions,
    }))
  );

  // Sinkronisasi data transparansi publik secara real-time dari Supabase (tanpa tabel akun/profiles)
  useEffect(() => {
    if (!isSupabaseConfigured) return;

    syncOrmawas?.();
    syncProkers?.();
    syncBudgetTransactions?.();

    const channel = supabase
      .channel('public-schema-db-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ormawa' },
        () => {
          syncOrmawas?.();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'proker' },
        () => {
          syncProkers?.();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'budget_transactions' },
        () => {
          syncBudgetTransactions?.();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [syncOrmawas, syncProkers, syncBudgetTransactions]);

  return (
    <Suspense fallback={<GenericPageSkeleton />}>
      <PublicLayout>
        <Suspense fallback={<GenericPageSkeleton />}>
          <RouteErrorBoundary fallbackHref="/" fallbackLabel="Kembali ke Beranda">
            <Routes>
              <Route path="/" element={<PublicLandingPage />} />
              <Route path="/publik" element={<Navigate to="/" replace />} />
              <Route path="/publik/dashboard" element={<PublicDashboardView />} />
              <Route path="/publik/pengawasan" element={<PublicPengawasanView />} />
              <Route path="/publik/proker" element={<PublicProkerView />} />
              <Route path="/publik/riwayat" element={<Navigate to="/publik/proker?tab=histori" replace />} />
              <Route path="/publik/history" element={<Navigate to="/publik/proker?tab=histori" replace />} />
              <Route path="/publik/struktur" element={<PublicStrukturView />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </RouteErrorBoundary>
        </Suspense>
        <Analytics />
      </PublicLayout>
    </Suspense>
  );
}
