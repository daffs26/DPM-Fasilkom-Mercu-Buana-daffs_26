import React, { useState, lazy, Suspense, useEffect, useRef } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from './store/useStore';
import { useShallow } from 'zustand/react/shallow';
import { AlertCircle } from 'lucide-react';
import Sidebar from './components/pengurus/layout/Sidebar';
import Header from './components/pengurus/layout/Header';
import DashboardView from './components/pengurus/dashboard/DashboardView';
import LoginView from './components/pengurus/auth/LoginView';
import RegisterView from './components/pengurus/auth/RegisterView';
import ForgotPasswordView from './components/pengurus/auth/ForgotPasswordView';
import { Analytics } from '@vercel/analytics/react';
import { notificationService } from './services/notificationService';
import { canPrintSP, useIsMobile, getMobileDirectPathForRole } from './utils/permissions';
import { supabase, isSupabaseConfigured } from './lib/supabaseClient';

// Consolidated primary domain containers loaded on-demand
const ProkerContainerView = lazy(() => import('./components/pengurus/proker/ProkerContainerView'));
const TransparansiContainerView = lazy(() => import('./components/pengurus/berkas/TransparansiContainerView'));
const PengawasanContainerView = lazy(() => import('./components/pengurus/audit/PengawasanContainerView'));
const KalenderContainerView = lazy(() => import('./components/pengurus/kalender/KalenderContainerView'));
const StrukturView = lazy(() => import('./components/pengurus/struktur/StrukturView'));
const KomisiKeuanganView = lazy(() => import('./components/pengurus/komisi/KomisiKeuanganView'));
const KomisiKominfoView = lazy(() => import('./components/pengurus/komisi/KomisiKominfoView'));
const KomisiBendaharaView = lazy(() => import('./components/pengurus/komisi/KomisiBendaharaView'));
const KomisiPengawasanView = lazy(() => import('./components/pengurus/komisi/KomisiPengawasanView'));
const PersetujuanAnggotaView = lazy(() => import('./components/pengurus/persetujuan/PersetujuanAnggotaView'));

// Public domain components
const PublicLayout = lazy(() => import('./components/pengunjung/PublicLayout'));
const PublicLandingPage = lazy(() => import('./components/pengunjung/PublicLandingPage'));
const PublicDashboardView = lazy(() => import('./components/pengunjung/PublicDashboardView'));
const PublicPengawasanView = lazy(() => import('./components/pengunjung/PublicPengawasanView'));
const PublicProkerView = lazy(() => import('./components/pengunjung/PublicProkerView'));
const PublicStrukturView = lazy(() => import('./components/pengunjung/PublicStrukturView'));

// Modals loaded on-demand (Disederhanakan & Lokasi Per Fitur)
const AddProkerModal = lazy(() => import('./components/pengurus/proker/TambahProkerModal'));
const ReviewProposalModal = lazy(() => import('./components/pengurus/proker/ReviewProposalModal'));
const DetailProkerModal = lazy(() => import('./components/pengurus/proker/DetailProkerModal'));
const AuditLPJModal = lazy(() => import('./components/pengurus/audit/AuditLpjModal'));
const IssueSPModal = lazy(() => import('./components/pengurus/sp/SuratPeringatanModals'));
const PrintDocModal = lazy(() => import('./components/pengurus/print/PrintDocModal'));
const SetPaguModal = lazy(() => import('./components/pengurus/anggaran/AturPaguModal'));
const AddTransactionModal = lazy(() => import('./components/pengurus/anggaran/TambahTransaksiModal'));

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
  GenericPageSkeleton
} from './components/ui/skeleton';

const SKELETON_MAP = {
  dashboard: DashboardSkeleton,
  proker: ProkerSkeleton,
  transparansi: BerkasSkeleton,
  anggaran: AnggaranSkeleton,
  audit: AuditSkeleton,
  kalender: KalenderSkeleton,
  berkas: BerkasSkeleton,
  template: TemplateSkeleton,
  sp: SuratPeringatanSkeleton,
  history: HistorySkeleton,
  struktur: GenericPageSkeleton,
  persetujuan: GenericPageSkeleton
};

function ViewLoadingFallback({ tab }) {
  const Component = SKELETON_MAP[tab] || GenericPageSkeleton;
  return <Component />;
}

class RouteErrorBoundary extends React.Component {
  state = { hasError: false, error: null };

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Route error caught:', error, errorInfo);
    const msg = error?.message || '';
    const isChunkError = 
      error?.name === 'ChunkLoadError' ||
      msg.includes('dynamically imported module') ||
      msg.includes('module script') ||
      msg.includes('chunk');

    if (isChunkError && typeof window !== 'undefined') {
      const lastReload = window.sessionStorage.getItem('auditmawa_chunk_reload');
      const now = Date.now();
      if (!lastReload || now - parseInt(lastReload, 10) > 15000) {
        window.sessionStorage.setItem('auditmawa_chunk_reload', String(now));
        window.location.reload();
      }
    }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="bg-white rounded-3xl p-8 sm:p-12 text-center border border-slate-200/80 shadow-soft max-w-lg mx-auto my-8">
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="font-extrabold text-slate-900 text-base">Terjadi Kendala Memuat Halaman</h3>
          <p className="text-xs text-slate-500 mt-1.5 mb-5 leading-relaxed">
            Halaman mungkin telah diperbarui ke versi terbaru atau terdapat kendala modul. Silakan muat ulang halaman untuk memperbarui aset aplikasi.
          </p>
          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold transition cursor-pointer shadow-xs"
            >
              Muat Ulang Halaman
            </button>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.href = '/dashboard';
              }}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold transition cursor-pointer"
            >
              Kembali ke Dashboard
            </button>
          </div>
          {import.meta.env.DEV && this.state.error && (
            <p className="mt-4 text-[10px] font-mono text-rose-500 bg-rose-50 p-2 rounded-lg text-left overflow-x-auto">
              {this.state.error.toString()}
            </p>
          )}
        </div>
      );
    }
    return this.props.children;
  }
}

function AuditToKomisiRedirect() {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  if (!params.get('tab')) params.set('tab', 'audit');
  return <Navigate to={`/komisi/pengawasan?${params.toString()}`} replace />;
}

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();

  const { activeTab, currentUser, logout, syncProkers, syncBudgetTransactions, syncUsers } = useStore(useShallow(state => ({ 
    activeTab: state.activeTab, 
    currentUser: state.currentUser,
    logout: state.logout,
    syncProkers: state.syncProkers,
    syncBudgetTransactions: state.syncBudgetTransactions,
    syncUsers: state.syncUsers
  })));
  const isGuest = currentUser?.role === 'guest';
  const isDpm = currentUser?.ormawaId === 'dpm' && !isGuest;
  const isMobile = useIsMobile();
  const directPath = (isMobile && isDpm) ? getMobileDirectPathForRole(currentUser?.role) : null;
  const [idleNotice, setIdleNotice] = useState('');
  const [prefilledLoginEmail, setPrefilledLoginEmail] = useState('');
  const lastActivityRef = useRef(0);

  // Sinkronkan URL path saat ini ke activeTab di Zustand store agar backward-compatible
  const rawPathTab = location.pathname.replace(/^\//, '') || 'dashboard';
  const getActiveTabFromPath = (path) => {
    if (['proker', 'history'].includes(path)) return 'proker';
    if (path === 'kalender') return 'kalender';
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
      'struktur',
      'komisi/keuangan',
      'komisi/kominfo',
      'komisi/bendahara',
      'komisi/pengawasan'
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

    // Saat user membuka web di HP atau login (pada dashboard / login), direct langsung ke komisi masing-masing
    const curPath = location.pathname;
    if (curPath === '/dashboard' || curPath === '/login') {
      navigate(targetPath, { replace: true });
    }
  }, [currentUser, isDpm, isMobile, location.pathname, navigate]);

  // 15-Minute Inactivity Auto-Logout (15 * 60 * 1000 ms)
  useEffect(() => {
    if (!currentUser) return;
    lastActivityRef.current = Date.now();

    // Reset activity timer on any user action
    const resetTimer = () => {
      lastActivityRef.current = Date.now();
    };

    const events = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click'];
    events.forEach(ev => window.addEventListener(ev, resetTimer, { passive: true }));

    const IDLE_TIMEOUT_MS = 15 * 60 * 1000; // 15 menit
    const intervalId = setInterval(() => {
      if (Date.now() - lastActivityRef.current >= IDLE_TIMEOUT_MS) {
        logout();
        setIdleNotice('Sesi Anda telah berakhir otomatis karena tidak ada aktivitas selama 15 menit demi keamanan akun.');
        navigate('/login');
      }
    }, 5000);

    return () => {
      events.forEach(ev => window.removeEventListener(ev, resetTimer));
      clearInterval(intervalId);
    };
  }, [currentUser, logout, navigate]);

  // Realtime Supabase Notification Subscription (Hybrid Realtime Sesuai PRD)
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
          linkTab: newNotif.link_tab || 'dashboard'
        });
      }
    );

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [currentUser, isGuest]);

  // Initial Cloud Data Sync & Supabase Realtime Channel
  useEffect(() => {
    if (!isSupabaseConfigured) return;

    // 1. Initial Sync saat aplikasi dimuat
    syncUsers?.();
    syncProkers?.();
    syncBudgetTransactions?.();

    // 2. Realtime listener untuk perubahan data di Supabase Cloud (multi-device sync)
    const channel = supabase
      .channel('schema-db-changes')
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
  }, [syncUsers, syncProkers, syncBudgetTransactions]);

  // Modal States
  const [isAddProkerOpen, setIsAddProkerOpen] = useState(false);
  const [initialProkerDate, setInitialProkerDate] = useState('');
  const [calendarSelectedDate, setCalendarSelectedDate] = useState('');
  const [selectedProkerForReview, setSelectedProkerForReview] = useState(null);
  const [selectedProkerForDetail, setSelectedProkerForDetail] = useState(null);
  const [selectedProkerForAudit, setSelectedProkerForAudit] = useState(null);
  const [isIssueSPOpen, setIsIssueSPOpen] = useState(false);
  const [printDocData, setPrintDocData] = useState(null);
  const [isSetPaguOpen, setIsSetPaguOpen] = useState(false);
  const [isAddTransactionOpen, setIsAddTransactionOpen] = useState(false);
  const [addTransactionConfig, setAddTransactionConfig] = useState({ mode: 'pengeluaran', ormawaId: '' });

  // Mobile sidebar state
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);


  const handleOpenAddTransaction = (mode = 'pengeluaran', ormawaId = '') => {
    if (isGuest) return;
    setAddTransactionConfig({ mode, ormawaId });
    setIsAddTransactionOpen(true);
  };

  const handleOpenAddProker = (date = '') => {
    if (isGuest) return;
    setInitialProkerDate(typeof date === 'string' ? date : '');
    setIsAddProkerOpen(true);
  };

  // 1. Tampilan Khusus Pengunjung Publik (Tanpa Login)
  const isPublicRoute = location.pathname === '/' || location.pathname.startsWith('/publik');
  const isAuthRoute = location.pathname === '/login' || location.pathname === '/register' || location.pathname === '/forgot-password';

  if (isPublicRoute) {
    return (
      <PublicLayout>
        <Suspense fallback={<GenericPageSkeleton />}>
          <RouteErrorBoundary>
            <Routes>
              <Route path="/" element={<PublicLandingPage />} />
              <Route path="/publik/dashboard" element={<PublicDashboardView />} />
              <Route path="/publik/pengawasan" element={<PublicPengawasanView />} />
              <Route path="/publik/proker" element={<PublicProkerView />} />
              <Route path="/publik/riwayat" element={<Navigate to="/publik/proker?tab=histori" replace />} />
              <Route path="/publik/history" element={<Navigate to="/publik/proker?tab=histori" replace />} />
              <Route path="/publik/struktur" element={<PublicStrukturView />} />
              <Route path="/publik/*" element={<Navigate to="/" replace />} />
            </Routes>
          </RouteErrorBoundary>
        </Suspense>
        <Analytics />
      </PublicLayout>
    );
  }

  // 2. Tampilan Khusus Autentikasi Pengurus (Login / Register / Forgot Password)
  if (isAuthRoute) {
    if (currentUser && currentUser.role !== 'guest' && currentUser.role !== 'civitas') {
      return <Navigate to={directPath || '/dashboard'} replace />;
    }
    return (
      <>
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
        <Analytics />
      </>
    );
  }

  // 3. Proteksi Website Pengurus (Wajib Login Username & Password Dahulu)
  if (!currentUser || currentUser.role === 'guest' || currentUser.role === 'civitas') {
    return <Navigate to="/login" replace />;
  }

  // Authenticated Routing: Dashboard and Sub-pages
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

      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 h-screen h-[100dvh] overflow-y-auto">
        <Header 
          onOpenAddProker={() => {
            if (currentPathTab === 'kalender' && calendarSelectedDate) {
              handleOpenAddProker(calendarSelectedDate);
            } else {
              handleOpenAddProker('');
            }
          }}
          onOpenIssueSP={() => setIsIssueSPOpen(true)}
          onToggleSidebar={() => setIsSidebarOpen(prev => !prev)}
        />

        <main className="flex-1 p-3 sm:p-5 lg:p-7 xl:p-8 max-w-[1440px] w-full mx-auto overflow-x-hidden">
          <Suspense fallback={<ViewLoadingFallback tab={currentPathTab} />}>
            <RouteErrorBoundary>
              <Routes>
                <Route path="/" element={<Navigate to={directPath || '/dashboard'} replace />} />
                <Route path="/login" element={<Navigate to={directPath || '/dashboard'} replace />} />
                <Route path="/register" element={<Navigate to={directPath || '/dashboard'} replace />} />
                
                <Route path="/dashboard" element={
                  directPath ? (
                    <Navigate to={directPath} replace />
                  ) : (
                    <DashboardView 
                      onOpenAddProker={() => handleOpenAddProker('')}
                      onReviewProposal={(proker) => setSelectedProkerForReview(proker)}
                      onAuditLPJ={(proker) => setSelectedProkerForAudit(proker)}
                    />
                  )
                } />

                <Route path="/proker" element={
                  <ProkerContainerView 
                    onOpenAddProker={handleOpenAddProker}
                    onReviewProposal={(proker) => setSelectedProkerForReview(proker)}
                    onOpenDetailProker={(proker) => setSelectedProkerForDetail(proker)}
                    onAuditLPJ={(proker) => setSelectedProkerForAudit(proker)}
                    onPrintDoc={(docData) => setPrintDocData(docData)}
                  />
                } />

                {/* Backward compatibility redirects for Proker */}
                <Route path="/history" element={<Navigate to="/proker?tab=histori" replace />} />

                {/* Standalone Kalender Jadwal View */}
                <Route path="/kalender" element={
                  <KalenderContainerView 
                    onOpenAddProker={handleOpenAddProker}
                    onReviewProposal={(proker) => setSelectedProkerForReview(proker)}
                    calendarSelectedDate={calendarSelectedDate}
                    onDateChange={setCalendarSelectedDate}
                  />
                } />

                <Route path="/transparansi" element={
                  <TransparansiContainerView 
                    onReviewProposal={(proker) => setSelectedProkerForReview(proker)}
                    onAuditLPJ={(proker) => setSelectedProkerForAudit(proker)}
                    onOpenSetPagu={() => setIsSetPaguOpen(true)}
                    onOpenAddTransaction={handleOpenAddTransaction}
                    onPrintDoc={(docData) => setPrintDocData(docData)}
                  />
                } />

                {/* Backward compatibility redirects for Transparansi */}
                <Route path="/berkas" element={<Navigate to="/transparansi?tab=berkas" replace />} />
                <Route path="/anggaran" element={<Navigate to="/transparansi?tab=anggaran" replace />} />
                <Route path="/template" element={<Navigate to="/transparansi?tab=template" replace />} />

                <Route path="/audit" element={
                  isDpm ? (
                    <AuditToKomisiRedirect />
                  ) : (
                    <PengawasanContainerView 
                      onAuditLPJ={(proker) => setSelectedProkerForAudit(proker)}
                      onOpenIssueSP={() => setIsIssueSPOpen(true)}
                      onPrintDoc={(docData) => setPrintDocData(docData)}
                    />
                  )
                } />

                {/* Backward compatibility redirects for Pengawasan */}
                <Route path="/sp" element={isDpm ? <Navigate to="/komisi/pengawasan?tab=sp" replace /> : <Navigate to="/audit?tab=sp" replace />} />

                {/* Struktur Organisasi DPM (Khusus Role DPM) */}
                <Route path="/struktur" element={isDpm ? <StrukturView /> : <Navigate to="/dashboard" replace />} />

                {/* Sub-menu Khusus Per-Komisi DPM (Workspace Tree) */}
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

                {/* Panel Persetujuan Anggota Pengurus (Khusus Ketua & Wakil DPM) */}
                <Route 
                  path="/persetujuan" 
                  element={
                    (currentUser?.role === 'ketua' || currentUser?.role === 'wakil') 
                      ? <PersetujuanAnggotaView /> 
                      : <Navigate to="/dashboard" replace />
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
          <IssueSPModal 
            isOpen={isIssueSPOpen} 
            onClose={() => setIsIssueSPOpen(false)}
          />
        )}

        {!!printDocData && (
          <PrintDocModal 
            isOpen={!!printDocData} 
            onClose={() => setPrintDocData(null)}
            documentData={printDocData}
          />
        )}

        {isSetPaguOpen && !isGuest && (
          <SetPaguModal 
            isOpen={isSetPaguOpen}
            onClose={() => setIsSetPaguOpen(false)}
          />
        )}

        {isAddTransactionOpen && !isGuest && (
          <AddTransactionModal 
            isOpen={isAddTransactionOpen}
            initialMode={addTransactionConfig.mode}
            initialOrmawa={addTransactionConfig.ormawaId}
            onClose={() => setIsAddTransactionOpen(false)}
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
