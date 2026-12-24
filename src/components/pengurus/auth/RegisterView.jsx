import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '@/store/useStore';
import { useShallow } from 'zustand/react/shallow';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  ArrowLeft, 
  Loader2,
  CheckCircle2, 
  AlertCircle, 
  ArrowRight,
  Eye,
  EyeOff,
  Check,
  Mail
} from 'lucide-react';
import DropdownSelect from '@/components/ui/dropdown-select';
import { cn } from '@/lib/utils';
import { authService } from '@/services/authService';
import { RATE_LIMIT_POLICIES } from '@/utils/rateLimiter';
import { useRateLimit } from '@/hooks/useRateLimit';

const DPM_ROLE_OPTIONS = [
  { value: 'komisi_pengawasan', label: 'Komisi Pengawasan' },
  { value: 'komisi_keuangan', label: 'Komisi Keuangan' },
  { value: 'komisi_kominfo', label: 'Komisi Kominfo' },
  { value: 'sekretaris_1', label: 'Sekretaris 1' },
  { value: 'sekretaris_2', label: 'Sekretaris 2' },
  { value: 'bendahara_1', label: 'Bendahara 1' },
  { value: 'bendahara_2', label: 'Bendahara 2' },
  { value: 'ketua', label: 'Ketua Umum' },
  { value: 'wakil', label: 'Wakil Ketua Umum' }
];

const ROLE_VALUE_MAP = {
  sekretaris_1: 'sekretaris',
  sekretaris_2: 'sekretaris',
  bendahara_1: 'bendahara',
  bendahara_2: 'bendahara'
};

export default function RegisterView({ onSwitchToLogin }) {
  const navigate = useNavigate();
  const { register } = useStore(useShallow(state => ({ register: state.register })));

  const handleGoToLogin = () => {
    if (typeof onSwitchToLogin === 'function') {
      onSwitchToLogin();
    } else {
      navigate('/login');
    }
  };
  
  // 6 Field Utama Registrasi
  const [name, setName] = useState('');
  const [nim, setNim] = useState('');
  const [gmail, setGmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState('komisi_pengawasan');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [registeredData, setRegisteredData] = useState(null);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const registerRateLimit = useRateLimit('auth:register', RATE_LIMIT_POLICIES.REGISTER);

  // Debounced Availability State
  const [isCheckingGmail, setIsCheckingGmail] = useState(false);
  const [isGmailTaken, setIsGmailTaken] = useState(false);
  const [isCheckingNim, setIsCheckingNim] = useState(false);
  const [isNimTaken, setIsNimTaken] = useState(false);

  // Aturan Validasi Gmail
  const getGmailFormatError = (val) => {
    if (!val) return '';
    if (/\s/.test(val)) return 'Alamat Gmail tidak boleh mengandung spasi';
    if (val.includes('+')) return 'Alamat Gmail tidak boleh menggunakan tanda plus (+)';
    
    // Pola format email dasar
    const emailPattern = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailPattern.test(val)) return 'Format alamat email tidak valid';

    // Penegasan domain @gmail.com
    if (!val.toLowerCase().endsWith('@gmail.com')) {
      return 'Wajib menggunakan alamat Gmail resmi (@gmail.com)';
    }

    const localPart = val.split('@')[0];
    if (localPart.length < 3) return 'Nama akun Gmail minimal 3 karakter';
    return '';
  };

  // Cek ketersediaan Gmail di database (Debounce 350ms)
  useEffect(() => {
    const clean = gmail.trim().toLowerCase();
    const formatErr = getGmailFormatError(clean);
    
    if (!clean || clean.length < 6 || formatErr) {
      setIsGmailTaken(false);
      setIsCheckingGmail(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsCheckingGmail(true);
      try {
        // Cek ketersediaan lokal di store terlebih dahulu
        const usersInStore = useStore.getState().users || [];
        const localTaken = usersInStore.some(u => 
          (u.email && u.email.toLowerCase() === clean) || 
          (u.gmail && u.gmail.toLowerCase() === clean)
        );

        if (localTaken) {
          setIsGmailTaken(true);
          setIsCheckingGmail(false);
          return;
        }

        const { available } = await authService.checkGmailAvailability(clean);
        setIsGmailTaken(!available);
      } catch {
        setIsGmailTaken(false);
      } finally {
        setIsCheckingGmail(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [gmail]);

  // Cek ketersediaan NIM di database (Debounce 350ms)
  useEffect(() => {
    const clean = nim.trim();
    if (!clean || clean.length < 8 || /[^0-9]/.test(clean)) {
      setIsNimTaken(false);
      setIsCheckingNim(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsCheckingNim(true);
      try {
        // Cek ketersediaan lokal di store terlebih dahulu
        const usersInStore = useStore.getState().users || [];
        const localTaken = usersInStore.some(u => u.nim === clean);
        if (localTaken) {
          setIsNimTaken(true);
          setIsCheckingNim(false);
          return;
        }

        const { available } = await authService.checkNimAvailability(clean);
        setIsNimTaken(!available);
      } catch {
        setIsNimTaken(false);
      } finally {
        setIsCheckingNim(false);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [nim]);

  // Validasi field individu
  const getNameError = (val) => {
    if (!val) return submitted ? 'Mohon masukkan nama lengkap Anda' : '';
    if (/[0-9]/.test(val)) return 'Nama harus berupa huruf saja (tanpa angka)';
    if (/[^a-zA-Z\s'.,]/.test(val)) return 'Nama hanya boleh mengandung huruf dan spasi';
    if (val.trim().length < 2) return 'Nama lengkap minimal 2 karakter';
    return '';
  };

  const getNimError = (val) => {
    if (!val) return submitted ? 'Mohon masukkan NIM Anda' : '';
    if (/[^0-9]/.test(val)) return 'NIM harus berupa angka saja';
    if (val.length < 8) return 'NIM minimal 8 digit angka';
    if (isNimTaken) return 'NIM ini sudah terdaftar pada akun lain';
    return '';
  };

  const getGmailError = (val) => {
    if (!val) return submitted ? 'Mohon masukkan alamat Gmail Anda' : '';
    const formatError = getGmailFormatError(val);
    if (formatError) return formatError;
    if (isGmailTaken) return 'Alamat Gmail ini sudah terdaftar pada akun lain';
    return '';
  };

  const getRoleError = (val) => {
    if (!val && submitted) return 'Silakan pilih Komisi / Jabatan DPM Anda';
    return '';
  };

  const getPasswordError = (val) => {
    if (!val) return submitted ? 'Mohon buat kata sandi akun' : '';
    if (val.length < 6) return 'Kata sandi minimal 6 karakter';
    return '';
  };

  const getConfirmPasswordError = (val, pwd) => {
    if (!val) return submitted ? 'Mohon konfirmasi kata sandi Anda' : '';
    if (val !== pwd) return 'Konfirmasi kata sandi tidak cocok';
    return '';
  };

  const nameError = getNameError(name);
  const nimError = getNimError(nim);
  const gmailError = getGmailError(gmail);
  const roleError = getRoleError(role);
  const passwordError = getPasswordError(password);
  const confirmPasswordError = getConfirmPasswordError(confirmPassword, password);

  const showNameError = (name.length > 0 && Boolean(nameError)) || (submitted && Boolean(nameError));
  const showNimError = (nim.length > 0 && Boolean(nimError)) || (submitted && Boolean(nimError));
  const showGmailError = (gmail.length > 0 && Boolean(gmailError)) || (submitted && Boolean(gmailError));
  const showRoleError = submitted && Boolean(roleError);
  const showPasswordError = (password.length > 0 && Boolean(passwordError)) || (submitted && Boolean(passwordError));
  const showConfirmPasswordError = (confirmPassword.length > 0 && Boolean(confirmPasswordError)) || (submitted && Boolean(confirmPasswordError));

  const isGmailValid = gmail.length >= 6 && !gmailError && !isCheckingGmail && !isGmailTaken;
  const isNimValid = nim.length >= 8 && !nimError && !isCheckingNim && !isNimTaken;
  const hasValidationError = Boolean(nameError || nimError || gmailError || roleError || passwordError || confirmPasswordError || isCheckingNim || isCheckingGmail);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitted(true);

    const rateStatus = registerRateLimit.check();
    if (!rateStatus.allowed) {
      setError(rateStatus.message);
      return;
    }

    if (!name || !nim || !gmail || !password || !confirmPassword || !role) {
      setError('Mohon lengkapi semua data pendaftaran yang masih kosong.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    if (hasValidationError) {
      setError('Mohon perbaiki data yang belum sesuai petunjuk.');
      return;
    }

    registerRateLimit.recordAttempt();
    setLoading(true);
    try {
      const cleanEmail = gmail.trim().toLowerCase();
      const mappedRole = ROLE_VALUE_MAP[role] || role;
      const result = await register({
        name: name.trim(),
        nim: nim.trim(),
        email: cleanEmail,
        gmail: cleanEmail,
        role: mappedRole,
        password
      });

      if (result.success) {
        setRegisteredData({
          name: name.trim(),
          nim: nim.trim(),
          gmail: cleanEmail,
          roleName: DPM_ROLE_OPTIONS.find(r => r.value === role)?.label || role,
          createdAt: new Date().toLocaleString('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })
        });
        setSuccess(true);
      } else {
        setError(result.message || 'Pendaftaran gagal.');
      }
    } catch (err) {
      console.error('[RegisterView] Error:', err);
      setError('Terjadi kendala saat memproses pendaftaran. Silakan periksa koneksi Anda.');
    } finally {
      setLoading(false);
    }
  };

  if (success && registeredData) {
    return (
      <div className="relative min-h-screen flex items-center justify-center bg-gradient-to-b from-slate-50 via-slate-100/50 to-red-50/20 p-4 sm:p-6 lg:p-8 overflow-hidden">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-red-100/35 rounded-full blur-3xl pointer-events-none -z-0"></div>

        <div className="relative z-10 w-full max-w-lg bg-white rounded-[2rem] sm:rounded-[2.5rem] shadow-2xl border border-slate-200/80 p-6 sm:p-8 animate-in fade-in zoom-in-95 duration-200">
          <div className="text-center mb-6">
            <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center mx-auto mb-3 shadow-sm ring-8 ring-amber-50">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">Pengajuan Akun Terkirim!</h2>
            <p className="text-xs text-slate-500 mt-1">
              Data pendaftaran akun pengurus DPM FASILKOM Anda telah tersimpan dan saat ini dalam antrean verifikasi Pimpinan DPM.
            </p>
          </div>

          <div className="space-y-3 mb-6 bg-slate-50 border border-slate-100 rounded-2xl p-4 divide-y divide-slate-100 text-xs">
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500">Nama Lengkap</span>
              <span className="font-bold text-slate-900">{registeredData.name}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500">NIM</span>
              <span className="font-mono font-semibold text-slate-800">{registeredData.nim}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500">Alamat Gmail</span>
              <span className="font-mono font-semibold text-slate-900">{registeredData.gmail}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500">Lembaga</span>
              <span className="font-bold text-red-600">DPM FASILKOM UMB</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500">Pengajuan Bagian</span>
              <span className="font-semibold text-slate-800">{registeredData.roleName}</span>
            </div>
            <div className="flex justify-between py-1.5 items-center">
              <span className="text-slate-500">Status Akun</span>
              <span className="font-bold text-amber-700 bg-amber-100/80 border border-amber-200 px-2 py-0.5 rounded-full text-[11px]">
                Menunggu Persetujuan
              </span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500">Waktu Pengajuan</span>
              <span className="text-slate-700">{registeredData.createdAt} WIB</span>
            </div>
          </div>

          <div className="p-3 bg-amber-50/80 border border-amber-200/70 rounded-xl text-amber-900 text-[11px] leading-relaxed mb-6">
            <strong>Catatan Otorisasi:</strong> Akun Anda baru dapat digunakan untuk login setelah disetujui dan diberikan penugasan definitif oleh Pimpinan DPM FASILKOM.
          </div>

          <Button
            type="button"
            onClick={handleGoToLogin}
            className="w-full h-12 rounded-xl font-bold bg-red-600 hover:bg-red-700 active:scale-95 text-white shadow-lg shadow-red-500/25 text-xs transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Masuk ke Halaman Login</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen flex items-center justify-center bg-gradient-to-b from-slate-50 via-slate-100/50 to-red-50/20 p-4 sm:p-6 lg:p-8 selection:bg-red-100 selection:text-red-900 overflow-hidden">
      {/* Ambient soft glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[550px] h-[550px] bg-red-100/25 rounded-full blur-3xl pointer-events-none -z-0"></div>
      <div className="absolute bottom-10 right-10 w-72 h-72 bg-red-100/20 rounded-full blur-3xl pointer-events-none -z-0"></div>

      <div className="relative z-10 w-full max-w-xl sm:max-w-2xl bg-white rounded-[2rem] sm:rounded-[2.5rem] shadow-[0_20px_60px_-15px_rgba(15,23,42,0.08)] border border-slate-200/80 p-6 sm:p-9 transition-all">
        {/* Tombol Kembali */}
        <button
          type="button"
          onClick={handleGoToLogin}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition mb-4 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Halaman Masuk</span>
        </button>

        {/* Header */}
        <div className="text-center mb-7">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Buat Akun Pengurus DPM
          </h1>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-100 rounded-xl flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <p className="text-xs font-semibold text-red-800 leading-tight">{error}</p>
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          {/* Baris 1: Nama Lengkap & NIM */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className={cn("text-xs font-semibold block", showNameError ? "text-rose-500" : "text-slate-700")}>
                Nama Lengkap
              </label>
              <Input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Muhammad Daffa"
                className={cn("h-11 rounded-xl text-xs", showNameError && "border-rose-400 ring-2 ring-rose-100")}
              />
              {showNameError && <p className="text-[11px] text-rose-500">{nameError}</p>}
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className={cn("text-xs font-semibold block", showNimError ? "text-rose-500" : "text-slate-700")}>
                  NIM
                </label>
                {isCheckingNim && (
                  <span className="text-[10px] text-red-600 flex items-center gap-1 font-medium">
                    <Loader2 className="w-2.5 h-2.5 animate-spin" /> Memeriksa...
                  </span>
                )}
                {isNimValid && (
                  <span className="text-[10px] text-emerald-600 flex items-center gap-0.5 font-bold">
                    <Check className="w-3 h-3" /> Tersedia
                  </span>
                )}
              </div>
              <Input
                type="text"
                value={nim}
                onChange={(e) => setNim(e.target.value.replace(/\D/g, ''))}
                placeholder="Contoh: 41822010001"
                className={cn("h-11 rounded-xl text-xs", showNimError && "border-rose-400 ring-2 ring-rose-100")}
              />
              {showNimError && <p className="text-[11px] text-rose-500">{nimError}</p>}
            </div>
          </div>

          {/* Baris 2: Alamat Gmail Resmi */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className={cn("text-xs font-semibold block", showGmailError ? "text-rose-500" : "text-slate-700")}>
                Alamat Gmail Resmi
              </label>
              {isCheckingGmail && (
                <span className="text-[10px] text-red-600 flex items-center gap-1 font-medium">
                  <Loader2 className="w-2.5 h-2.5 animate-spin" /> Memeriksa...
                </span>
              )}
              {isGmailValid && (
                <span className="text-[10px] text-emerald-600 flex items-center gap-0.5 font-bold">
                  <Check className="w-3 h-3" /> Tersedia
                </span>
              )}
            </div>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                type="email"
                value={gmail}
                onChange={(e) => setGmail(e.target.value.toLowerCase())}
                placeholder="nama.anda@gmail.com"
                className={cn("h-11 rounded-xl text-xs pl-10", showGmailError && "border-rose-400 ring-2 ring-rose-100")}
                autoCapitalize="none"
              />
            </div>
            {showGmailError && <p className="text-[11px] text-rose-500">{gmailError}</p>}
          </div>

          {/* Baris 3: Kata Sandi & Konfirmasi */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className={cn("text-xs font-semibold block", showPasswordError ? "text-rose-500" : "text-slate-700")}>
                Kata Sandi
              </label>
              <div className="relative flex items-center">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className={cn("h-11 rounded-xl text-xs pr-10", showPasswordError && "border-rose-400 ring-2 ring-rose-100")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {showPasswordError && <p className="text-[11px] text-rose-500">{passwordError}</p>}
            </div>

            <div className="space-y-1">
              <label className={cn("text-xs font-semibold block", showConfirmPasswordError ? "text-rose-500" : "text-slate-700")}>
                Konfirmasi Kata Sandi
              </label>
              <div className="relative flex items-center">
                <Input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi"
                  className={cn("h-11 rounded-xl text-xs pr-10", showConfirmPasswordError && "border-rose-400 ring-2 ring-rose-100")}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 text-slate-400 hover:text-slate-600 transition cursor-pointer"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {showConfirmPasswordError && <p className="text-[11px] text-rose-500">{confirmPasswordError}</p>}
            </div>
          </div>

          {/* Baris 4: Pengajuan Komisi / Jabatan DPM */}
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className={cn("text-xs font-semibold block", showRoleError ? "text-rose-500" : "text-slate-700")}>
                Pengajuan Komisi / Bagian DPM
              </label>
              <span className="text-[10px] text-slate-400">Ditetapkan oleh Pimpinan</span>
            </div>
            <DropdownSelect
              value={role}
              onChange={setRole}
              options={DPM_ROLE_OPTIONS}
              placeholder="Pilih Komisi / Bagian DPM"
              triggerClassName="h-11 rounded-xl text-xs bg-white border-slate-200"
            />
            {showRoleError && <p className="text-[11px] text-rose-500">{roleError}</p>}
          </div>

          <Button
            type="submit"
            disabled={loading || registerRateLimit.isBlocked}
            className="w-full h-12 rounded-xl font-bold text-sm bg-red-600 hover:bg-red-700 disabled:bg-slate-300 disabled:text-slate-600 text-white shadow-lg shadow-red-500/25 disabled:shadow-none transition-all mt-3 cursor-pointer disabled:cursor-not-allowed"
          >
            {loading ? (
              <div className="flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Memproses Pendaftaran...</span>
              </div>
            ) : registerRateLimit.isBlocked ? (
              <span>Tunggu {registerRateLimit.cooldownLabel}</span>
            ) : (
              <span>Daftarkan Akun Pengurus DPM</span>
            )}
          </Button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-slate-500 font-medium">
            Sudah memiliki akun pengurus?{' '}
            <button
              type="button"
              onClick={handleGoToLogin}
              className="text-red-600 font-bold hover:text-red-700 hover:underline transition-colors cursor-pointer"
            >
              Masuk sekarang
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
