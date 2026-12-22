import React, { useState } from 'react';
import { useStore } from '@/store/useStore';
import { useShallow } from 'zustand/react/shallow';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  KeyRound, 
  ShieldCheck, 
  ArrowLeft, 
  ArrowRight, 
  Mail, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { RATE_LIMIT_POLICIES } from '@/utils/rateLimiter';
import { useRateLimit } from '@/hooks/useRateLimit';

export default function ForgotPasswordView({ onSwitchToLogin, onPasswordResetSuccess }) {
  const { verifyResetIdentity, resetPassword } = useStore(useShallow(state => ({
    verifyResetIdentity: state.verifyResetIdentity,
    resetPassword: state.resetPassword
  })));

  // Steps: 1 = Verifikasi Identitas, 2 = Set Password Baru, 3 = Sukses
  const [step, setStep] = useState(1);

  // Form Fields Step 1
  const [nim, setNim] = useState('');
  const [gmail, setGmail] = useState('');
  const [verifiedAccount, setVerifiedAccount] = useState(null);

  // Form Fields Step 2
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Status & Validation
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [submittedStep1, setSubmittedStep1] = useState(false);
  const [submittedStep2, setSubmittedStep2] = useState(false);
  const resetRateLimit = useRateLimit('auth:reset', RATE_LIMIT_POLICIES.PASSWORD_RESET);

  // Masking nama demi privasi (contoh: Muhammad Daffa -> M*******d D***a)
  const maskName = (fullName) => {
    if (!fullName) return '';
    return fullName
      .split(' ')
      .map(part => {
        if (part.length <= 2) return part;
        return part[0] + '*'.repeat(Math.max(1, part.length - 2)) + part[part.length - 1];
      })
      .join(' ');
  };

  // Indikator Kekuatan Password
  const calculatePasswordStrength = (pwd) => {
    if (!pwd) return { score: 0, label: '', color: 'bg-slate-200' };
    let score = 0;
    if (pwd.length >= 6) score += 1;
    if (pwd.length >= 8) score += 1;
    if (/[A-Z]/.test(pwd) || /[a-z]/.test(pwd)) score += 1;
    if (/[0-9]/.test(pwd)) score += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) score += 1;

    if (score <= 2) return { score: 1, label: 'Lemah', color: 'bg-rose-500', text: 'text-rose-600' };
    if (score <= 4) return { score: 2, label: 'Sedang', color: 'bg-amber-500', text: 'text-amber-600' };
    return { score: 3, label: 'Kuat & Aman', color: 'bg-emerald-500', text: 'text-emerald-600' };
  };

  const strength = calculatePasswordStrength(newPassword);

  // Step 1: Verifikasi Akun
  const handleVerifyIdentity = async (e) => {
    e.preventDefault();
    setError('');
    setSubmittedStep1(true);

    const rateStatus = resetRateLimit.check();
    if (!rateStatus.allowed) {
      setError(rateStatus.message);
      return;
    }

    const cleanNim = nim.trim();
    const cleanGmail = gmail.trim().toLowerCase();

    if (!cleanNim || !cleanGmail) {
      setError('Mohon lengkapi NIM dan Alamat Gmail terdaftar Anda.');
      return;
    }

    if (!cleanGmail.endsWith('@gmail.com')) {
      setError('Alamat email harus menggunakan domain resmi @gmail.com.');
      return;
    }

    setLoading(true);
    try {
      const res = await verifyResetIdentity(cleanNim, cleanGmail);
      if (res.success) {
        setVerifiedAccount(res);
        setStep(2);
        setError('');
      } else {
        const hit = resetRateLimit.recordAttempt();
        setError(!hit.allowed ? hit.message : (res.message || 'Kombinasi NIM dan Alamat Gmail tidak cocok dengan data pengurus terdaftar.'));
      }
    } catch {
      resetRateLimit.recordAttempt();
      setError('Terjadi kendala saat memeriksa identitas. Periksa koneksi dan coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Simpan Kata Sandi Baru
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setSubmittedStep2(true);

    const rateStatus = resetRateLimit.check();
    if (!rateStatus.allowed) {
      setError(rateStatus.message);
      return;
    }

    if (!newPassword || !confirmPassword) {
      setError('Mohon masukkan kata sandi baru dan konfirmasinya.');
      return;
    }

    if (newPassword.length < 6) {
      setError('Kata sandi baru minimal harus 6 karakter.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setLoading(true);
    try {
      const res = await resetPassword({
        nim: nim.trim(),
        email: gmail.trim().toLowerCase(),
        newPassword
      });

      if (res.success) {
        resetRateLimit.reset();
        setStep(3);
        setError('');
        if (onPasswordResetSuccess) {
          onPasswordResetSuccess(gmail.trim().toLowerCase());
        }
      } else {
        const hit = resetRateLimit.recordAttempt();
        setError(!hit.allowed ? hit.message : (res.message || 'Gagal memperbarui kata sandi. Silakan coba lagi.'));
      }
    } catch {
      resetRateLimit.recordAttempt();
      setError('Terjadi kesalahan koneksi saat memperbarui kata sandi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-[#f3f4f9] p-4 sm:p-6 lg:p-8">
      {/* Mobile Background */}
      <div className="fixed inset-0 z-0 md:hidden overflow-hidden pointer-events-none">
        <img 
          src="/umb-building.jpg" 
          alt="Universitas Mercu Buana" 
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px]"></div>
      </div>

      <div className="relative z-10 w-full max-w-4xl lg:max-w-5xl bg-white/95 md:bg-white backdrop-blur-md md:backdrop-blur-none rounded-[2rem] sm:rounded-[2.5rem] shadow-2xl border border-white/40 md:border-slate-100 overflow-hidden flex flex-col md:flex-row p-3 sm:p-4 gap-4 md:gap-8 items-center justify-center">
        
        {/* Left Side: Photo & Information */}
        <div className="relative w-full md:w-[340px] lg:w-[365px] shrink-0 aspect-[9/16] rounded-[2rem] overflow-hidden hidden md:flex flex-col justify-between p-6 lg:p-8 text-white">
          <div className="absolute inset-0 z-0">
            <img 
              src="/umb-building.jpg" 
              alt="Universitas Mercu Buana" 
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/40 to-slate-950/50"></div>
          </div>

          {/* Top Logo & Title */}
          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 p-2 flex items-center justify-center shadow-lg">
                <img 
                  src="/logos/logo-dpm.png" 
                  alt="Logo DPM" 
                  className="w-full h-full object-contain drop-shadow"
                />
              </div>
              <div>
                <p className="text-[11px] font-mono tracking-widest text-red-400 font-bold uppercase">
                  Security Gateway
                </p>
                <h1 className="text-base font-extrabold tracking-tight">AUDITMAWA UMB</h1>
              </div>
            </div>
          </div>

          {/* Bottom Card Information */}
          <div className="relative z-10 space-y-3">
            <div className="p-4 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 space-y-2">
              <div className="flex items-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Pemulihan Mandiri Aman</span>
              </div>
              <p className="text-xs text-white/90 leading-relaxed">
                Pemulihan akun divalidasi langsung menggunakan integrasi NIM Kemahasiswaan dan Gmail Resmi yang telah terverifikasi di DPM FASILKOM.
              </p>
            </div>
            <p className="text-[11px] text-white/60 text-center font-mono">
              Fakultas Ilmu Komputer • Universitas Mercu Buana
            </p>
          </div>
        </div>

        {/* Right Side: Step-by-Step Reset Form */}
        <div className="w-full flex-1 max-w-md mx-auto py-4 px-2 sm:px-4">
          
          {/* Header Navigation */}
          <div className="mb-6">
            <button
              type="button"
              onClick={onSwitchToLogin}
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors cursor-pointer mb-4 group"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
              <span>Kembali ke Halaman Masuk</span>
            </button>

            <div className="flex items-center gap-2.5 mb-1.5">
              <div className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shadow-xs">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  {step === 3 ? 'Sandi Berhasil Diperbarui' : 'Atur Ulang Kata Sandi'}
                </h2>
                <p className="text-xs text-slate-500 font-medium">
                  {step === 1 && 'Langkah 1 dari 2: Verifikasi Identitas Pengurus'}
                  {step === 2 && 'Langkah 2 dari 2: Buat Kata Sandi Baru'}
                  {step === 3 && 'Akses Akun Telah Dipulihkan'}
                </p>
              </div>
            </div>

            {/* Stepper Progress Bar */}
            <div className="grid grid-cols-2 gap-2 mt-4">
              <div className={cn(
                "h-1.5 rounded-full transition-all duration-300",
                step >= 1 ? "bg-red-600" : "bg-slate-100"
              )} />
              <div className={cn(
                "h-1.5 rounded-full transition-all duration-300",
                step >= 2 ? "bg-red-600" : "bg-slate-100"
              )} />
            </div>
          </div>

          {/* Alert Error Box */}
          {error && (
            <div className="mb-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2.5 animate-in fade-in duration-200 shadow-2xs">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1 font-medium leading-relaxed">{error}</div>
            </div>
          )}

          {/* ========================================================================= */}
          {/* STEP 1: VERIFIKASI IDENTITAS (NIM & GMAIL)                                */}
          {/* ========================================================================= */}
          {step === 1 && (
            <form onSubmit={handleVerifyIdentity} className="space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Masukkan <strong>NIM</strong> dan <strong>Alamat Gmail Resmi</strong> yang Anda gunakan saat mendaftarkan akun pengurus DPM.
              </p>

              {/* Input NIM */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  NIM Mahasiswa
                </label>
                <div className="relative flex items-center">
                  <Input
                    type="text"
                    value={nim}
                    onChange={(e) => setNim(e.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="Contoh: 41822010001"
                    maxLength={14}
                    className="h-11 rounded-xl bg-white text-sm border-slate-200 focus-visible:ring-red-600 focus-visible:border-red-600 shadow-2xs"
                  />
                </div>
                {submittedStep1 && !nim && (
                  <p className="text-[11px] text-rose-500 font-medium">Mohon masukkan NIM Anda.</p>
                )}
              </div>

              {/* Input Gmail */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Alamat Gmail Terdaftar
                </label>
                <div className="relative flex items-center">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                  <Input
                    type="email"
                    value={gmail}
                    onChange={(e) => setGmail(e.target.value.trim().toLowerCase())}
                    placeholder="nama@gmail.com"
                    className="h-11 rounded-xl bg-white text-sm pl-10 border-slate-200 focus-visible:ring-red-600 focus-visible:border-red-600 shadow-2xs"
                  />
                </div>
                {submittedStep1 && !gmail && (
                  <p className="text-[11px] text-rose-500 font-medium">Mohon masukkan alamat Gmail terdaftar Anda.</p>
                )}
              </div>

              <Button
                type="submit"
                disabled={loading || resetRateLimit.isBlocked}
                className="w-full h-11 rounded-xl font-bold text-sm bg-red-600 hover:bg-red-700 disabled:bg-slate-300 disabled:text-slate-600 text-white shadow-md shadow-red-500/20 disabled:shadow-none transition-all mt-2 cursor-pointer disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Memverifikasi Akun...</span>
                  </div>
                ) : resetRateLimit.isBlocked ? (
                  <span>Tunggu {resetRateLimit.cooldownLabel}</span>
                ) : (
                  <div className="flex items-center justify-center gap-2">
                    <span>Lanjutkan ke Atur Sandi</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                )}
              </Button>
            </form>
          )}

          {/* ========================================================================= */}
          {/* STEP 2: BUAT KATA SANDI BARU                                              */}
          {/* ========================================================================= */}
          {step === 2 && (
            <form onSubmit={handleResetPassword} className="space-y-4 animate-in fade-in duration-200">
              {/* Kartu Profil Terverifikasi */}
              {verifiedAccount && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-red-100 text-red-700 font-black text-sm flex items-center justify-center shrink-0">
                    {verifiedAccount.name ? verifiedAccount.name.slice(0, 2).toUpperCase() : 'DP'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {maskName(verifiedAccount.name)}
                      </p>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0">
                        Terverifikasi
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 font-mono truncate">
                      NIM: {verifiedAccount.nim} • {verifiedAccount.email}
                    </p>
                  </div>
                </div>
              )}

              {/* Input Sandi Baru */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Kata Sandi Baru
                </label>
                <div className="relative flex items-center">
                  <Input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="h-11 rounded-xl bg-white text-sm pr-10 border-slate-200 focus-visible:ring-red-600 focus-visible:border-red-600 shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-3 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Strength Meter */}
                {newPassword.length > 0 && (
                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-500 font-medium">Kekuatan Sandi:</span>
                      <span className={cn("font-bold", strength.text)}>{strength.label}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 h-1.5">
                      <div className={cn("rounded-full", strength.score >= 1 ? strength.color : "bg-slate-200")} />
                      <div className={cn("rounded-full", strength.score >= 2 ? strength.color : "bg-slate-200")} />
                      <div className={cn("rounded-full", strength.score >= 3 ? strength.color : "bg-slate-200")} />
                    </div>
                  </div>
                )}
              </div>

              {/* Input Konfirmasi Sandi */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Konfirmasi Kata Sandi Baru
                </label>
                <div className="relative flex items-center">
                  <Input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi baru"
                    className="h-11 rounded-xl bg-white text-sm pr-10 border-slate-200 focus-visible:ring-red-600 focus-visible:border-red-600 shadow-2xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {submittedStep2 && confirmPassword && newPassword !== confirmPassword && (
                  <p className="text-[11px] text-rose-500 font-medium">Konfirmasi kata sandi tidak cocok.</p>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStep(1)}
                  className="h-11 rounded-xl border-slate-200 text-slate-700 font-bold text-sm cursor-pointer"
                >
                  Ganti Akun
                </Button>
                <Button
                  type="submit"
                  disabled={loading || resetRateLimit.isBlocked}
                  className="flex-1 h-11 rounded-xl font-bold text-sm bg-red-600 hover:bg-red-700 disabled:bg-slate-300 disabled:text-slate-600 text-white shadow-md shadow-red-500/20 disabled:shadow-none transition-all cursor-pointer disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Menyimpan Sandi...</span>
                    </div>
                  ) : resetRateLimit.isBlocked ? (
                    <span>Tunggu {resetRateLimit.cooldownLabel}</span>
                  ) : (
                    <span>Perbarui Kata Sandi</span>
                  )}
                </Button>
              </div>
            </form>
          )}

          {/* ========================================================================= */}
          {/* STEP 3: SUKSES                                                            */}
          {/* ========================================================================= */}
          {step === 3 && (
            <div className="text-center py-4 space-y-4 animate-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-3xl bg-emerald-50 border border-emerald-200 text-emerald-600 mx-auto flex items-center justify-center shadow-lg shadow-emerald-500/10">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div className="space-y-1.5">
                <h3 className="text-lg font-black text-slate-900 tracking-tight">
                  Kata Sandi Berhasil Diperbarui!
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed max-w-sm mx-auto">
                  Kata sandi baru untuk akun pengurus <strong>{gmail}</strong> telah aktif. Anda dapat langsung masuk menggunakan kata sandi baru.
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-left space-y-1.5 text-xs text-slate-600">
                <div className="flex items-center gap-2 text-slate-800 font-bold text-[11px] uppercase tracking-wider">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Tips Keamanan Akun DPM</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Pastikan tidak membagikan kata sandi kepada orang lain demi menjaga integritas data pengawasan dan keuangan mahasiswa.
                </p>
              </div>

              <Button
                type="button"
                onClick={onSwitchToLogin}
                className="w-full h-11 rounded-xl font-bold text-sm bg-red-600 hover:bg-red-700 text-white shadow-md shadow-red-500/20 cursor-pointer"
              >
                Masuk ke Akun Sekarang
              </Button>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
