import React, { useState } from 'react';
import { useStore } from '@/store/useStore';
import { useShallow } from 'zustand/react/shallow';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  AlertCircle, 
  Eye,
  EyeOff,
  Clock,
  UserX,
  X,
  RotateCcw,
  ShieldAlert
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { RATE_LIMIT_POLICIES } from '@/utils/rateLimiter';
import { useRateLimit } from '@/hooks/useRateLimit';

const IS_DEMO_LOGIN_ENABLED = import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true';

const DPM_DEMO_ACCOUNTS = [
  { username: 'ketua', title: 'Ketua', sub: 'Pimpinan', badge: 'KT', badgeBg: 'bg-slate-900 text-white' },
  { username: 'wakil', title: 'Wakil', sub: 'Pimpinan', badge: 'WK', badgeBg: 'bg-slate-800 text-white' },
  { username: 'sekretaris', title: 'Sekretaris', sub: 'Kesekretariatan', badge: 'SK', badgeBg: 'bg-emerald-800 text-white' },
  { username: 'bendahara', title: 'Bendahara', sub: 'Kebendaharaan', badge: 'BD', badgeBg: 'bg-amber-800 text-white' },
  { username: 'pengawasan', title: 'Pengawasan', sub: 'Komisi I', badge: 'K1', badgeBg: 'bg-red-800 text-white' },
  { username: 'keuangan', title: 'Keuangan', sub: 'Komisi II', badge: 'K2', badgeBg: 'bg-slate-700 text-white' },
  { username: 'kominfo', title: 'Kominfo', sub: 'Komisi III', badge: 'K3', badgeBg: 'bg-purple-800 text-white' }
];

export default function LoginView({ 
  onSwitchToRegister, 
  onSwitchToForgotPassword,
  prefilledIdentifier = '',
  notice, 
  onClearNotice 
}) {
  const { login, directLogin } = useStore(useShallow(state => ({ 
    login: state.login, 
    directLogin: state.directLogin
  })));
  const [username, setUsername] = useState(prefilledIdentifier || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [approvalModal, setApprovalModal] = useState(null); // null | { type: 'pending' | 'rejected', reason?: string, message?: string }
  const loginRateLimit = useRateLimit('auth:login', RATE_LIMIT_POLICIES.LOGIN);

  const isNumericOnly = /^\d+$/.test(username.trim());

  const getUsernameError = (val) => {
    if (!val && submitted) return 'Mohon masukkan alamat Gmail atau NIM Anda';
    if (/\s/.test(val)) return 'Gmail atau NIM tidak boleh mengandung spasi';
    return '';
  };

  const getPasswordError = (val) => {
    if (!val && submitted) return 'Mohon masukkan kata sandi Anda';
    return '';
  };

  const usernameError = getUsernameError(username);
  const passwordError = getPasswordError(password);

  const showUsernameError = (username.length > 0 && Boolean(usernameError)) || (submitted && Boolean(usernameError));
  const showPasswordError = submitted && Boolean(passwordError);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitted(true);
    onClearNotice?.();

    const rateStatus = loginRateLimit.check();
    if (!rateStatus.allowed) {
      setError(rateStatus.message);
      return;
    }
    
    const cleanIdentifier = username.trim();
    if (!cleanIdentifier || !password || usernameError || passwordError) {
      return;
    }

    setLoading(true);
    try {
      const result = await login(cleanIdentifier, password);
      if (result.success) {
        loginRateLimit.reset();
      } else {
        if (result.status === 'pending') {
          setApprovalModal({
            type: 'pending',
            message: result.message
          });
        } else if (result.status === 'rejected') {
          setApprovalModal({
            type: 'rejected',
            reason: result.reason || 'Berkas atau kualifikasi pendaftaran belum memenuhi formasi periode ini.',
            message: result.message
          });
        } else {
          const attemptResult = loginRateLimit.recordAttempt();
          if (!attemptResult.allowed) {
            setError(attemptResult.message);
          } else if (attemptResult.remainingAttempts <= 2) {
            setError(`${result.message} (Sisa ${attemptResult.remainingAttempts} percobaan sebelum jeda sementara.)`);
          } else {
            setError(result.message);
          }
        }
      }
    } catch (err) {
      console.error('[LoginView] Error:', err);
      loginRateLimit.recordAttempt();
      setError('Terjadi kendala saat login. Silakan periksa koneksi Anda dan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = (demoUsername) => {
    if (!IS_DEMO_LOGIN_ENABLED) return;
    setError('');
    setSubmitted(false);
    onClearNotice?.();

    const directRes = directLogin(demoUsername);
    if (!directRes?.success) {
      setError(directRes?.message || 'Gagal masuk ke akun demo.');
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-[#f3f4f9] p-4 sm:p-6 lg:p-8">
      {/* Mobile Background: UMB Building Photo */}
      <div className="fixed inset-0 z-0 md:hidden overflow-hidden pointer-events-none">
        <img 
          src="/umb-building.jpg" 
          alt="Universitas Mercu Buana" 
          decoding="async"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px]"></div>
      </div>

      <div className="relative z-10 w-full max-w-4xl lg:max-w-5xl bg-white/95 md:bg-white backdrop-blur-md md:backdrop-blur-none rounded-[2rem] sm:rounded-[2.5rem] shadow-2xl border border-white/40 md:border-slate-100 overflow-hidden flex flex-col md:flex-row p-3 sm:p-4 gap-4 md:gap-8 items-center justify-center">
        
        {/* Left Side: UMB Image with Original 9:16 Ratio (No Crop) */}
        <div className="relative w-full md:w-[340px] lg:w-[365px] shrink-0 aspect-[9/16] rounded-[2rem] overflow-hidden hidden md:flex flex-col justify-between p-6 lg:p-8 text-white">
          {/* Background Image & Gradient */}
          <div className="absolute inset-0 z-0">
            <img 
              src="/umb-building.jpg" 
              alt="Universitas Mercu Buana" 
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-black/20 to-slate-950/40"></div>
          </div>

          {/* Top Left Logo */}
          <div className="relative z-10">
            <div className="w-11 h-11 rounded-2xl bg-white/95 backdrop-blur-xs border border-white/40 p-1.5 flex items-center justify-center shadow-lg">
              <img src="/logos/logo-dpm.png" alt="DPM FASILKOM UMB" className="w-full h-full object-contain" />
            </div>
          </div>

          {/* Bottom Left Text */}
          <div className="relative z-10 mt-auto pt-16">
            <h2 className="text-2xl lg:text-3xl font-extrabold leading-tight tracking-tight text-white">
              Sistem Informasi<br />
              Audit Ormawa Fasilkom UMB
            </h2>
          </div>
        </div>

        {/* Right Side: Login Form */}
        <div className="w-full flex-1 flex flex-col justify-center px-3 sm:px-8 lg:px-12 py-5 sm:py-6">
          
          <div className="mb-1 sm:mb-2">
            <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight mb-2 sm:mb-3">Portal Pengurus DPM FASILKOM UNIVERSITAS MERCU BUANA</h1>
          </div>

          {notice && (
            <div className="mb-5 p-3.5 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-amber-900 text-xs">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium leading-snug">{notice}</div>
            </div>
          )}

          {error && (
            <div className={cn(
              "mb-5 p-3.5 rounded-xl flex items-start gap-2.5 border",
              error.toLowerCase().includes('antrean') || error.toLowerCase().includes('menunggu')
                ? "bg-amber-50 border-amber-200 text-amber-900"
                : "bg-red-50 border-red-100 text-red-800"
            )}>
              <AlertCircle className={cn(
                "w-4 h-4 shrink-0 mt-0.5",
                error.toLowerCase().includes('antrean') || error.toLowerCase().includes('menunggu')
                  ? "text-amber-600"
                  : "text-red-600"
              )} />
              <p className="text-xs font-semibold leading-snug">{error}</p>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className={cn(
                "text-sm font-semibold block transition-colors",
                showUsernameError ? "text-rose-500" : "text-slate-800"
              )}>
                Gmail atau NIM
              </label>
              <div className="relative flex items-center">
                <span className={cn(
                  "absolute left-3 flex items-center justify-center select-none transition-colors",
                  showUsernameError ? "text-rose-400" : "text-slate-400"
                )}>
                  {isNumericOnly ? (
                    <span className="font-bold text-[10px] bg-red-50 text-red-700 border border-red-200 px-1.5 py-0.5 rounded tracking-wide">
                      NIM
                    </span>
                  ) : username.includes('@') ? (
                    <span className="font-bold text-[10px] bg-red-50 text-red-700 border border-red-200 px-1.5 py-0.5 rounded tracking-wide">
                      GMAIL
                    </span>
                  ) : (
                    <span className="font-bold text-sm">@</span>
                  )}
                </span>
                <Input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase())}
                  className={cn(
                    "h-12 rounded-xl bg-white text-sm placeholder:text-slate-400 transition-all",
                    isNumericOnly ? "pl-12" : username.includes('@') ? "pl-16" : "pl-8",
                    showUsernameError
                      ? "border-rose-400 ring-2 ring-rose-100 text-rose-950 focus-visible:ring-rose-200 focus-visible:border-rose-500 bg-rose-50/15"
                      : "border-slate-200 focus-visible:ring-red-600 focus-visible:border-red-600 shadow-sm"
                  )}
                  placeholder="nama.anda@gmail.com atau NIM"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck="false"
                />
              </div>
              {showUsernameError && (
                <p className="text-[12px] text-rose-500 font-medium mt-1 leading-tight animate-in fade-in duration-150">
                  {usernameError}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className={cn(
                  "text-sm font-semibold block transition-colors",
                  showPasswordError ? "text-rose-500" : "text-slate-800"
                )}>
                  Kata Sandi
                </label>
                <div className="flex items-center gap-2">
                  {IS_DEMO_LOGIN_ENABLED && (
                    <>
                      <span className="text-xs text-slate-400 font-mono hidden sm:inline">Demo: 123</span>
                      <span className="text-slate-300 hidden sm:inline">•</span>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={onSwitchToForgotPassword}
                    className="text-xs font-semibold text-red-600 hover:text-red-700 hover:underline transition-colors cursor-pointer"
                  >
                    Lupa sandi?
                  </button>
                </div>
              </div>
              <div className="relative flex items-center">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={cn(
                    "h-12 rounded-xl bg-white text-sm placeholder:text-slate-400 transition-all pr-11",
                    showPasswordError
                      ? "border-rose-400 ring-2 ring-rose-100 text-rose-950 focus-visible:ring-rose-200 focus-visible:border-rose-500 bg-rose-50/15"
                      : "border-slate-200 focus-visible:ring-red-600 focus-visible:border-red-600 shadow-sm"
                  )}
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                  title={showPassword ? "Sembunyikan sandi" : "Lihat sandi"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {showPasswordError && (
                <p className="text-[12px] text-rose-500 font-medium mt-1 leading-tight animate-in fade-in duration-150">
                  {passwordError}
                </p>
              )}
            </div>

            <Button
              type="submit"
              disabled={loading || loginRateLimit.isBlocked}
              className="w-full h-12 rounded-xl font-bold text-sm bg-red-600 hover:bg-red-700 disabled:bg-slate-300 disabled:text-slate-600 text-white shadow-lg shadow-red-500/25 disabled:shadow-none transition-all mt-4 cursor-pointer disabled:cursor-not-allowed active:scale-98"
            >
              {loading ? (
                <div className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Memverifikasi...</span>
                </div>
              ) : loginRateLimit.isBlocked ? (
                <span>Tunggu {loginRateLimit.cooldownLabel}</span>
              ) : (
                <span>Masuk ke Sistem</span>
              )}
            </Button>
          </form>

          {/* Section: Direct Demo Login (1-Klik) */}
          {IS_DEMO_LOGIN_ENABLED && (
          <div className="mt-5 p-3.5 bg-slate-50 border border-slate-200/80 rounded-2xl">
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <span className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1.5 uppercase tracking-wider">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                Akses Cepat Komisi DPM (1-Klik)
              </span>
              <span className="text-[10px] font-bold text-amber-700 bg-amber-100/70 border border-amber-300 px-2 py-0.5 rounded-full">
                Mode Demo
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {DPM_DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.username}
                  type="button"
                  onClick={() => handleDemoLogin(acc.username)}
                  className="flex items-center gap-2 p-2 sm:p-2.5 min-h-[44px] rounded-xl bg-white border border-slate-200 hover:border-slate-800 hover:bg-slate-900 hover:text-white transition shadow-2xs group text-left cursor-pointer active:scale-95"
                >
                  <div className={cn(
                    "w-6 h-6 rounded-lg flex items-center justify-center font-bold text-[10px] shrink-0 group-hover:bg-white group-hover:text-slate-900 transition-colors",
                    acc.badgeBg
                  )}>
                    {acc.badge}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold truncate leading-tight">{acc.title}</p>
                    <p className="text-[10px] text-slate-400 group-hover:text-slate-300 truncate leading-tight">{acc.sub}</p>
                  </div>
                </button>
              ))}
            </div>
            <p className="text-[10px] text-slate-400 text-center mt-2 italic">
              *Klik komisi untuk langsung mencoba wewenang dan batasan fiturnya (sandi demo: 123).
            </p>
          </div>
          )}

          <div className="mt-5 text-center">
            <p className="text-sm text-slate-500 font-medium">
              Belum memiliki akun pengurus?{' '}
              <button 
                type="button" 
                onClick={onSwitchToRegister}
                className="text-red-600 font-bold hover:text-red-700 hover:underline transition-colors cursor-pointer"
              >
                Daftar sekarang
              </button>
            </p>
          </div>
        </div>
      </div>

      {/* Modal Status Persetujuan Pimpinan (Pending & Rejected) */}
      {approvalModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200/90 overflow-hidden animate-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50/70">
              <div className="flex items-center gap-3">
                <div className={cn(
                  "w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border",
                  approvalModal.type === 'pending'
                    ? "bg-amber-50 text-amber-600 border-amber-200/80"
                    : "bg-red-50 text-red-600 border-red-200/80"
                )}>
                  {approvalModal.type === 'pending' ? (
                    <Clock className="w-5 h-5 stroke-[2.2]" />
                  ) : (
                    <UserX className="w-5 h-5 stroke-[2.2]" />
                  )}
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm sm:text-base leading-tight">
                    {approvalModal.type === 'pending' ? 'Menunggu Verifikasi Pimpinan' : 'Permohonan Belum Disetujui'}
                  </h3>
                  <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                    DPM FASILKOM Universitas Mercu Buana
                  </p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setApprovalModal(null)} 
                className="w-8 h-8 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition cursor-pointer"
                title="Tutup dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 space-y-4 text-xs text-slate-600 leading-relaxed">
              {approvalModal.type === 'pending' ? (
                <>
                  <p>
                    Pendaftaran akun calon pengurus Anda telah tersimpan dengan aman di sistem. Saat ini berkas dan akun Anda berada dalam antrean persetujuan oleh <strong className="text-slate-900 font-bold">Ketua Umum</strong> atau <strong className="text-slate-900 font-bold">Wakil Ketua DPM</strong>.
                  </p>
                  
                  <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/70 space-y-2 text-amber-950">
                    <div className="flex items-center gap-2 font-bold text-[11px] text-amber-900">
                      <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>Prosedur Aktivasi Akun</span>
                    </div>
                    <ul className="list-disc list-inside space-y-1 text-[11px] text-amber-900/90 pl-1">
                      <li>Pimpinan akan meninjau kualifikasi dan ketersediaan kuota komisi.</li>
                      <li>Setelah disetujui, Anda dapat langsung masuk dengan Gmail dan sandi ini.</li>
                      <li>Silakan konfirmasi ke pengurus DPM jika membutuhkan proses mendesak.</li>
                    </ul>
                  </div>
                </>
              ) : (
                <>
                  <p>
                    Mohon maaf, permohonan pendaftaran kepengurusan Anda saat ini belum dapat disetujui oleh pimpinan DPM FASILKOM UMB.
                  </p>

                  <div className="p-3.5 rounded-2xl bg-red-50/70 border border-red-200/70 space-y-1.5 text-red-950">
                    <span className="text-[10px] uppercase font-bold text-red-800 tracking-wider block">
                      Catatan Resmi dari Pimpinan:
                    </span>
                    <p className="font-semibold text-xs text-red-900 bg-white/80 p-2.5 rounded-xl border border-red-100">
                      {approvalModal.reason || 'Berkas atau kuota komisi belum memenuhi kriteria penerimaan kepengurusan.'}
                    </p>
                  </div>

                  <p className="text-[11px] text-slate-500">
                    Anda dapat memperbarui data atau memilih komisi lain dengan melakukan pendaftaran ulang menggunakan formulir registrasi pengurus.
                  </p>
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-end gap-2.5">
              {approvalModal.type === 'rejected' && (
                <button
                  type="button"
                  onClick={() => {
                    setApprovalModal(null);
                    onSwitchToRegister?.();
                  }}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-[#8B1015] hover:bg-red-800 text-white font-bold text-xs shadow-xs transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Daftar Ulang Sekarang</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setApprovalModal(null)}
                className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-xs hover:bg-slate-50 transition active:scale-95 cursor-pointer flex items-center justify-center"
              >
                {approvalModal.type === 'pending' ? 'Saya Mengerti' : 'Tutup'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
