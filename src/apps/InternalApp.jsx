import React, { useState, lazy, Suspense, useEffect, useRef } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import { useShallow } from 'zustand/react/shallow';
import { useStore } from '@/store/useStore';
import LoginView from '@/components/pengurus/auth/LoginView';
import RouteErrorBoundary from '@/components/shared/RouteErrorBoundary';
import { notificationService } from '@/services/notificationService';
import { canPrintSP, useIsMobile, getMobileDirectPathForRole } from '@/utils/permissions';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import {
  DashboardSkeleton,
  ProkerSkeleton,
  AnggaranSkeleton,
  AuditSkeleton,
  KalenderSkeleton,
  BerkasSkeleton,
  TemplateSkeleton,
  SuratPeringatanSkeleton,
  HistorySkeleton,
  GenericPageSkeleton,
} from '@/components/ui/skeleton';

const loadSidebar = () => import('@/components/pengurus/layout/Sidebar');
const loadHeader = () => import('@/components/pengurus/layout/Header');
const loadDashboardView = () => import('@/components/pengurus/dashboard/DashboardView');

const Sidebar = lazy(loadSidebar);
const Header = lazy(loadHeader);
const DashboardView = lazy(loadDashboardView);
const RegisterView = lazy(() => import('@/components/pengurus/auth/RegisterView'));
const ForgotPasswordView = lazy(() => import('@/components/pengurus/auth/ForgotPasswordView'));
const ProkerContainerView = lazy(() => import('@/components/pengurus/proker/ProkerContainerView'));
const TransparansiContainerView = lazy(() => import('@/components/pengurus/berkas/TransparansiContainerView'));
const PengawasanContainerView = lazy(() => import('@/components/pengurus/audit/PengawasanContainerView'));
const KalenderContainerView = lazy(() => import('@/components/pengurus/kalender/KalenderContainerView'));
const RiwayatAktivitasView = lazy(() => import('@/components/pengurus/history/RiwayatAktivitasView'));
const StrukturView = lazy(() => import('@/components/pengurus/struktur/StrukturView'));
const KomisiKeuanganView = lazy(() => import('@/components/pengurus/komisi/KomisiKeuanganView'));
const KomisiKominfoView = lazy(() => import('@/components/pengurus/komisi/KomisiKominfoView'));
const KomisiBendaharaView = lazy(() => import('@/components/pengurus/komisi/KomisiBendaharaView'));
const KomisiPengawasanView = lazy(() => import('@/components/pengurus/komisi/KomisiPengawasanView'));
const PersetujuanAnggotaView = lazy(() => import('@/components/pengurus/persetujuan/PersetujuanAnggotaView'));

const AddProkerModal = lazy(() => import('@/components/pengurus/proker/TambahProkerModal'));
const ReviewProposalModal = lazy(() => import('@/components/pengurus/proker/ReviewProposalModal'));
const DetailProkerModal = lazy(() => import('@/components/pengurus/proker/DetailProkerModal'));
const AuditLPJModal = lazy(() => import('@/components/pengurus/audit/AuditLpjModal'));
const IssueSPModal = lazy(() => import('@/components/pengurus/sp/SuratPeringatanModals'));
const PrintDocModal = lazy(() => import('@/components/pengurus/print/PrintDocModal'));

const SKELETON_MAP = {
  dashboard: DashboardSkeleton,
  proker: ProkerSkeleton,
  transparansi: BerkasSkeleton,
  anggaran: AnggaranSkeleton,
  audit: AuditSkeleton,
  kalender: KalenderSkeleton,
  'riwayat-aktivitas': HistorySkeleton,
  berkas: BerkasSkeleton,
  template: TemplateSkeleton,
  sp: SuratPeringatanSkeleton,
  history: HistorySkeleton,
  struktur: GenericPageSkeleton,
  persetujuan: GenericPageSkeleton,
};

function ViewLoadingFallback({ tab }) {
  const Component = SKELETON_MAP[tab] || GenericPageSkeleton;
  return <Component />;
}

function AuditToKomisiRedirect() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  if (!params.get('tab')) params.set('tab', 'audit');
  return <Navigate to={`/komisi/pengawasan?${params.toString()}`} replace />;
}

export default function InternalApp() {
  const location = useLocation();
  const navigate = useNavigate();

  const { activeTab, currentUser, logout, syncOrmawas, syncProkers, syncBudgetTransactions, syncUsers } = useStore(
    useShallow((state) => ({
      activeTab: state.activeTab,
      currentUser: state.currentUser,
      logout: state.logout,
      syncOrmawas: state.syncOrmawas,
      syncProkers: state.syncProkers,
      syncBudgetTransactions: state.syncBudgetTransactions,
      syncUsers: state.syncUsers,
    }))
  );

  const isGuest = currentUser?.role === 'guest' || currentUser?.role === 'civitas';
  const isDpm = currentUser?.ormawaId === 'dpm' && !isGuest;
  const isMobile = useIsMobile();
  const directPath = isMobile && isDpm ? getMobileDirectPathForRole(currentUser?.role) : null;
  const [idleNotice, setIdleNotice] = useState('');
  const [prefilledLoginEmail, setPrefilledLoginEmail] = useState('');
  const lastActivityRef = useRef(0);

  // Pastikan portal internal tidak terindeks mesin pencari (defense-in-depth)
  useEffect(() => {
    let robotsMeta = document.querySelector('meta[name="robots"]');
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.setAttribute('name', 'robots');
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.setAttribute('content', 'noindex, nofollow, noarchive');
  }, []);

  const rawPathTab = location.pathname.replace(/^\//, '') || 'dashboard';
  const getActiveTabFromPath = (path) => {
    if (['proker', 'history'].includes(path)) return 'proker';
    if (path === 'kalender') return 'kalender';
    if (path === 'riwayat-aktivitas') return 'riwayat-aktivitas';
    if (['transparansi', 'berkas', 'anggaran', 'template'].includes(path)) return 'transparansi';
    if (['audit', 'sp'].includes(path)) return 'audit';
    return path || 'dashboard';
  };
  const currentPathTab = getActiveTabFromPath(rawPathTab);

  useEffect(() => {
    const validTabs = [
      'dashboard',
      'proker',
      'transparansi',
      'audit',
      'kalender',
      'riwayat-aktivitas',
      'struktur',
      'komisi/keuangan',
      'komisi/kominfo',
      'komisi/bendahara',
      'komisi/pengawasan',
    ];
    if (validTabs.includes(currentPathTab) && currentPathTab !== activeTab) {
      useStore.getState().setActiveTab(currentPathTab);
    }
  }, [currentPathTab, activeTab]);

  // Auto-direct komisi role on mobile device (Kecuali Ketua & Wakil)
  useEffect(() => {
    if (!currentUser || !isDpm || !isMobile) return;

    const targetPath = getMobileDirectPathForRole(currentUser.role);
    if (!targetPath) return;

    const curPath = location.pathname;
    if (curPath === '/dashboard' || curPath === '/login' || curPath === '/') {
      navigate(targetPath, { replace: true });
    }
  }, [currentUser, isDpm, isMobile, location.pathname, navigate]);

  // 15-Minute Inactivity Auto-Logout
  useEffect(() => {
    if (!currentUser) return;
    lastActivityRef.current = Date.now();

    const resetTimer = () => {
      lastActivityRef.current = Date.now();
    };

    const events = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));

    const IDLE_TIMEOUT_MS = 15 * 60 * 1000;
    const intervalId = setInterval(() => {
      if (Date.now() - lastActivityRef.current >= IDLE_TIMEOUT_MS) {
        logout();
        setIdleNotice('Sesi Anda telah berakhir otomatis karena tidak ada aktivitas selama 15 menit demi keamanan akun.');
        navigate('/login');
      }
    }, 5000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
      clearInterval(intervalId);
    };
  }, [currentUser, logout, navigate]);

  // Realtime Supabase Notification Subscription
  useEffect(() => {
    if (!currentUser || isGuest) return;

    const unsubscribe = notificationService.subscribeNotifications(
      currentUser.ormawaId,
      currentUser.id,
      (newNotif) => {
        useStore.getState().addNotification({
          id: newNotif.id,
          title: newNotif.title,
          message: newNotif.message,
          time: 'Baru saja',
          type: newNotif.type || 'system',
          targetOrmawaId: newNotif.recipient_ormawa_id,
          isRead: false,
          linkTab: newNotif.link_tab || 'dashboard',
        });
      }
    );

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [currentUser, isGuest]);

  // Initial Cloud Data Sync & Supabase Realtime Channel (hanya setelah pengurus login)
  useEffect(() => {
    if (!isSupabaseConfigured || !currentUser || isGuest) return;

    syncOrmawas?.();
    syncUsers?.();
    syncProkers?.();
    syncBudgetTransactions?.();

    const channel = supabase
      .channel('internal-schema-db-changes')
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
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'profiles' },
        () => {
          syncUsers?.();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [currentUser, isGuest, syncOrmawas, syncUsers, syncProkers, syncBudgetTransactions]);

  // Modal States
  const [isAddProkerOpen, setIsAddProkerOpen] = useState(false);
  const [initialProkerDate, setInitialProkerDate] = useState('');
  const [calendarSelectedDate, setCalendarSelectedDate] = useState('');
  const [selectedProkerForReview, setSelectedProkerForReview] = useState(null);
  const [selectedProkerForDetail, setSelectedProkerForDetail] = useState(null);
  const [selectedProkerForAudit, setSelectedProkerForAudit] = useState(null);
  const [isIssueSPOpen, setIsIssueSPOpen] = useState(false);
  const [printDocData, setPrintDocData] = useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const handleOpenAddProker = (date = '') => {
    if (isGuest) return;
    setInitialProkerDate(typeof date === 'string' ? date : '');
    setIsAddProkerOpen(true);
  };

  const isAuthRoute =
    location.pathname === '/login' ||
    location.pathname === '/register' ||
    location.pathname === '/forgot-password';

  // Prefetch shell dashboard saat browser idle di halaman login agar transisi masuk terasa instan
  useEffect(() => {
    if (!isAuthRoute) return undefined;
    const prefetch = () => {
      loadSidebar();
      loadHeader();
      loadDashboardView();
    };
    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const idleId = window.requestIdleCallback(prefetch, { timeout: 1500 });
      return () => window.cancelIdleCallback(idleId);
    }
    const timerId = window.setTimeout(prefetch, 400);
    return () => window.clearTimeout(timerId);
  }, [isAuthRoute]);

  // 1. Autentikasi Pengurus (Login / Register / Forgot Password)
  if (isAuthRoute) {
    if (currentUser && currentUser.role !== 'guest' && currentUser.role !== 'civitas') {
      return <Navigate to={directPath || '/dashboard'} replace />;
    }
    return (
      <>
        <Suspense fallback={<div className="min-h-screen bg-[#f3f4f9]" />}>
          <Routes>
            <Route
              path="/register"
              element={<RegisterView onSwitchToLogin={() => navigate('/login')} />}
            />
            <Route
              path="/forgot-password"
              element={
                <ForgotPasswordView
                  onSwitchToLogin={() => navigate('/login')}
                  onPasswordResetSuccess={(email) => {
                    setPrefilledLoginEmail(email);
                  }}
                />
              }
            />
            <Route
              path="/login"
              element={
                <LoginView
                  onSwitchToRegister={() => navigate('/register')}
                  onSwitchToForgotPassword={() => navigate('/forgot-password')}
                  prefilledIdentifier={prefilledLoginEmail}
                  notice={idleNotice}
                  onClearNotice={() => setIdleNotice('')}
                />
              }
            />
          </Routes>
        </Suspense>
        <Analytics />
      </>
    );
  }

  // 2. Proteksi Portal Pengurus (Wajib Login Dahulu)
  if (!currentUser || currentUser.role === 'guest' || currentUser.role === 'civitas') {
    return <Navigate to="/login" replace />;
  }

  // 3. Authenticated Workspace
  return (
    <>
      <div className="flex h-screen h-[100dvh] overflow-hidden bg-[#F8FAFC] text-slate-900 font-sans selection:bg-slate-900 selection:text-amber-400">
        {isSidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm overlay-backdrop lg:hidden"
            onClick={() => setIsSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        <Suspense fallback={<aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200/80 bg-white" aria-hidden="true" />}>
          <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />
        </Suspense>

        <div className="flex-1 flex flex-col min-w-0 h-screen h-[100dvh] overflow-y-auto">
          <Suspense fallback={<header className="h-16 shrink-0 border-b border-slate-200/80 bg-white" aria-hidden="true" />}>
            <Header
              onOpenAddProker={() => {
                if (currentPathTab === 'kalender' && calendarSelectedDate) {
                  handleOpenAddProker(calendarSelectedDate);
                } else {
                  handleOpenAddProker('');
                }
              }}
              onOpenIssueSP={() => setIsIssueSPOpen(true)}
              onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
            />
          </Suspense>

          <main className="flex-1 p-3 sm:p-5 lg:p-7 xl:p-8 max-w-[1440px] w-full mx-auto overflow-x-hidden">
            <Suspense fallback={<ViewLoadingFallback tab={currentPathTab} />}>
              <RouteErrorBoundary fallbackHref="/dashboard" fallbackLabel="Kembali ke Dashboard">
                <Routes>
                  <Route path="/" element={<Navigate to={directPath || '/dashboard'} replace />} />
                  <Route path="/login" element={<Navigate to={directPath || '/dashboard'} replace />} />
                  <Route path="/register" element={<Navigate to={directPath || '/dashboard'} replace />} />

                  <Route
                    path="/dashboard"
                    element={
                      directPath ? (
                        <Navigate to={directPath} replace />
                      ) : (
                        <DashboardView
                          onOpenAddProker={() => handleOpenAddProker('')}
                          onReviewProposal={(proker) => setSelectedProkerForReview(proker)}
                          onAuditLPJ={(proker) => setSelectedProkerForAudit(proker)}
                        />
                      )
                    }
                  />

                  <Route
                    path="/proker"
                    element={
                      <ProkerContainerView
                        onOpenAddProker={handleOpenAddProker}
                        onReviewProposal={(proker) => setSelectedProkerForReview(proker)}
                        onOpenDetailProker={(proker) => setSelectedProkerForDetail(proker)}
                        onAuditLPJ={(proker) => setSelectedProkerForAudit(proker)}
                        onPrintDoc={(docData) => setPrintDocData(docData)}
                      />
                    }
                  />

                  <Route path="/history" element={<Navigate to="/proker?tab=histori" replace />} />

                  <Route
                    path="/kalender"
                    element={
                      <KalenderContainerView
                        onOpenAddProker={handleOpenAddProker}
                        onReviewProposal={(proker) => setSelectedProkerForReview(proker)}
                        calendarSelectedDate={calendarSelectedDate}
                        onDateChange={setCalendarSelectedDate}
                      />
                    }
                  />

                  <Route
                    path="/riwayat-aktivitas"
                    element={<RiwayatAktivitasView />}
                  />

                  <Route
                    path="/transparansi"
                    element={
                      isGuest ? (
                        <Navigate to="/dashboard" replace />
                      ) : (
                        <TransparansiContainerView
                          onReviewProposal={(proker) => setSelectedProkerForReview(proker)}
                          onAuditLPJ={(proker) => setSelectedProkerForAudit(proker)}
                        />
                      )
                    }
                  />

                  <Route path="/berkas" element={isGuest ? <Navigate to="/dashboard" replace /> : <Navigate to="/transparansi?tab=berkas" replace />} />
                  <Route path="/anggaran" element={<Navigate to="/dashboard" replace />} />
                  <Route path="/template" element={isGuest ? <Navigate to="/dashboard" replace /> : <Navigate to="/transparansi?tab=template" replace />} />

                  <Route
                    path="/audit"
                    element={
                      isDpm ? (
                        <AuditToKomisiRedirect />
                      ) : (
                        <PengawasanContainerView
                          onAuditLPJ={(proker) => setSelectedProkerForAudit(proker)}
                          onOpenIssueSP={() => setIsIssueSPOpen(true)}
                          onPrintDoc={(docData) => setPrintDocData(docData)}
                        />
                      )
                    }
                  />

                  <Route
                    path="/sp"
                    element={
                      isDpm ? (
                        <Navigate to="/komisi/pengawasan?tab=sp" replace />
                      ) : (
                        <Navigate to="/audit?tab=sp" replace />
                      )
                    }
                  />

                  <Route path="/struktur" element={isDpm ? <StrukturView /> : <Navigate to="/dashboard" replace />} />

                  <Route path="/komisi/keuangan" element={isDpm ? <KomisiKeuanganView /> : <Navigate to="/dashboard" replace />} />
                  <Route path="/komisi/kominfo" element={isDpm ? <KomisiKominfoView /> : <Navigate to="/dashboard" replace />} />
                  <Route path="/komisi/bendahara" element={isDpm ? <KomisiBendaharaView /> : <Navigate to="/dashboard" replace />} />
                  <Route
                    path="/komisi/pengawasan"
                    element={
                      isDpm ? (
                        <KomisiPengawasanView
                          onAuditLPJ={(proker) => setSelectedProkerForAudit(proker)}
                          onOpenAddProker={() => handleOpenAddProker('')}
                          onPrintDoc={(docData) => setPrintDocData(docData)}
                        />
                      ) : (
                        <Navigate to="/dashboard" replace />
                      )
                    }
                  />

                  <Route
                    path="/persetujuan"
                    element={
                      currentUser?.role === 'ketua' || currentUser?.role === 'wakil' ? (
                        <PersetujuanAnggotaView />
                      ) : (
                        <Navigate to="/dashboard" replace />
                      )
                    }
                  />

                  <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
              </RouteErrorBoundary>
            </Suspense>
          </main>
        </div>

        <Suspense fallback={null}>
          {isAddProkerOpen && !isGuest && (
            <AddProkerModal
              isOpen={isAddProkerOpen}
              onClose={() => {
                setIsAddProkerOpen(false);
                setInitialProkerDate('');
              }}
              initialDate={initialProkerDate}
            />
          )}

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

          {isIssueSPOpen && canPrintSP(currentUser?.role, currentUser?.ormawaId) && (
            <IssueSPModal isOpen={isIssueSPOpen} onClose={() => setIsIssueSPOpen(false)} />
          )}

          {!!printDocData && (
            <PrintDocModal
              isOpen={!!printDocData}
              onClose={() => setPrintDocData(null)}
              documentData={printDocData}
            />
          )}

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
              onPrintRundown={(docData) => {
                setPrintDocData(docData);
              }}
            />
          )}
        </Suspense>
      </div>
      <Analytics />
    </>
  );
}
