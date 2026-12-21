import React, { useState, useMemo, useEffect } from 'react';
import { useStore } from '@/store/useStore';
import { useShallow } from 'zustand/react/shallow';
import { 
  UserCheck, 
  UserX, 
  Clock, 
  ShieldCheck, 
  Search, 
  Mail, 
  Calendar, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  ArrowRightLeft,
  ChevronDown,
  RefreshCw,
  UserPlus
} from 'lucide-react';

const KOMISI_OPTIONS = [
  { value: 'komisi_pengawasan', label: 'Komisi Pengawasan' },
  { value: 'komisi_keuangan', label: 'Komisi Keuangan' },
  { value: 'komisi_kominfo', label: 'Komisi Komunikasi & Informasi' },
  { value: 'sekretaris', label: 'Sekretariat DPM' },
  { value: 'bendahara', label: 'Bendahara DPM' }
];

function getRoleBadge(role) {
  switch ((role || '').toLowerCase()) {
    case 'ketua':
    case 'wakil':
      return { label: 'Pimpinan Utama', style: 'bg-red-50 text-red-700 border-red-200' };
    case 'sekretaris':
      return { label: 'Sekretariat DPM', style: 'bg-slate-100 text-slate-800 border-slate-300' };
    case 'bendahara':
      return { label: 'Bendahara DPM', style: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
    case 'komisi_pengawasan':
      return { label: 'Komisi Pengawasan', style: 'bg-amber-50 text-amber-900 border-amber-200' };
    case 'komisi_keuangan':
      return { label: 'Komisi Keuangan', style: 'bg-sky-50 text-sky-800 border-sky-200' };
    case 'komisi_kominfo':
      return { label: 'Komisi Kominfo', style: 'bg-purple-50 text-purple-800 border-purple-200' };
    default:
      return { label: 'Anggota DPM', style: 'bg-slate-50 text-slate-700 border-slate-200' };
  }
}

export default function PersetujuanAnggotaView() {
  const { 
    users = [], 
    currentUser, 
    approveUser, 
    rejectUser, 
    mutateUserRole, 
    deactivateUser,
    syncUsers,
    addMockPendingUser
  } = useStore(useShallow(state => ({
    users: state.users,
    currentUser: state.currentUser,
    approveUser: state.approveUser,
    rejectUser: state.rejectUser,
    mutateUserRole: state.mutateUserRole,
    deactivateUser: state.deactivateUser,
    syncUsers: state.syncUsers,
    addMockPendingUser: state.addMockPendingUser
  })));

  const isPimpinan = currentUser?.role === 'ketua' || currentUser?.role === 'wakil';

  const [activeTab, setActiveTab] = useState('pending'); // 'pending' | 'active'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedKomisiFilter, setSelectedKomisiFilter] = useState('all');
  const [isSyncing, setIsSyncing] = useState(false);

  // Modal State
  const [selectedUserForApproval, setSelectedUserForApproval] = useState(null);
  const [approvalRole, setApprovalRole] = useState('komisi_pengawasan');
  const [selectedUserForReject, setSelectedUserForReject] = useState(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [selectedUserForMutasi, setSelectedUserForMutasi] = useState(null);
  const [mutasiRole, setMutasiRole] = useState('');
  const [selectedUserForDeactivate, setSelectedUserForDeactivate] = useState(null);
  const [deactivateReason, setDeactivateReason] = useState('');

  // Feedback State
  const [actionSuccess, setActionSuccess] = useState('');
  const [actionError, setActionError] = useState('');

  // Sinkronisasi data saat komponen dimuat
  useEffect(() => {
    if (typeof syncUsers === 'function') {
      syncUsers();
    }
  }, [syncUsers]);

  const handleManualSync = async () => {
    setIsSyncing(true);
    try {
      if (typeof syncUsers === 'function') {
        await syncUsers();
      }
      setActionSuccess('Data permohonan berhasil diperbarui dari database.');
    } catch {
      setActionError('Gagal menyinkronkan data.');
    } finally {
      setTimeout(() => setIsSyncing(false), 500);
    }
  };

  const handleCreateMock = () => {
    if (typeof addMockPendingUser === 'function') {
      const res = addMockPendingUser();
      if (res?.success) {
        setActionSuccess(`Berhasil menambahkan akun uji coba: ${res.user.name}. Kartu permohonan siap ditinjau.`);
      }
    }
  };

  // Filter Lists
  const pendingUsers = useMemo(() => {
    return users.filter(u => u.status === 'pending');
  }, [users]);

  const activeUsers = useMemo(() => {
    return users.filter(u => u.status === 'approved' && u.role !== 'guest' && u.role !== 'civitas');
  }, [users]);

  const filteredActiveUsers = useMemo(() => {
    return activeUsers.filter(u => {
      const matchSearch = 
        (u.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (u.nim || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        (u.email || u.gmail || '').toLowerCase().includes(searchQuery.toLowerCase());

      const matchKomisi = selectedKomisiFilter === 'all' || u.role === selectedKomisiFilter;
      return matchSearch && matchKomisi;
    });
  }, [activeUsers, searchQuery, selectedKomisiFilter]);

  // Handler Approval
  const handleOpenApproveModal = (user) => {
    setSelectedUserForApproval(user);
    setApprovalRole(user.role || user.commission_choice || 'komisi_pengawasan');
    setActionSuccess('');
    setActionError('');
  };

  const handleConfirmApprove = async () => {
    if (!selectedUserForApproval) return;
    try {
      const res = await approveUser(selectedUserForApproval.id, approvalRole);
      if (res?.success) {
        setActionSuccess(`Akun ${selectedUserForApproval.name} berhasil disetujui untuk ${getRoleBadge(approvalRole).label}.`);
        setSelectedUserForApproval(null);
      } else {
        setActionError(res?.message || 'Gagal menyetujui akun');
      }
    } catch (e) {
      setActionError(e.message || 'Terjadi kesalahan sistem');
    }
  };

  // Handler Rejection
  const handleOpenRejectModal = (user) => {
    setSelectedUserForReject(user);
    setRejectionReason('Formasi komisi telah penuh atau berkas belum memenuhi kualifikasi kepengurusan.');
    setActionSuccess('');
    setActionError('');
  };

  const handleConfirmReject = async () => {
    if (!selectedUserForReject) return;
    try {
      const res = await rejectUser(selectedUserForReject.id, rejectionReason.trim());
      if (res?.success) {
        setActionSuccess(`Permohonan ${selectedUserForReject.name} telah ditolak dengan catatan resmi.`);
        setSelectedUserForReject(null);
      } else {
        setActionError(res?.message || 'Gagal menolak permohonan');
      }
    } catch (e) {
      setActionError(e.message || 'Terjadi kesalahan sistem');
    }
  };

  // Handler Mutasi
  const handleOpenMutasiModal = (user) => {
    setSelectedUserForMutasi(user);
    setMutasiRole(user.role || 'komisi_pengawasan');
    setActionSuccess('');
    setActionError('');
  };

  const handleConfirmMutasi = async () => {
    if (!selectedUserForMutasi) return;
    try {
      if (typeof mutateUserRole === 'function') {
        await mutateUserRole(selectedUserForMutasi.id, mutasiRole);
      } else {
        await approveUser(selectedUserForMutasi.id, mutasiRole);
      }
      setActionSuccess(`Jabatan ${selectedUserForMutasi.name} berhasil dimutasi ke ${getRoleBadge(mutasiRole).label}.`);
      setSelectedUserForMutasi(null);
    } catch (e) {
      setActionError(e.message || 'Gagal memutasi jabatan');
    }
  };

  // Handler Deactivate
  const handleOpenDeactivateModal = (user) => {
    setSelectedUserForDeactivate(user);
    setDeactivateReason('Demisioner akhir masa jabatan atau status cuti akademik.');
    setActionSuccess('');
    setActionError('');
  };

  const handleConfirmDeactivate = async () => {
    if (!selectedUserForDeactivate) return;
    try {
      if (typeof deactivateUser === 'function') {
        await deactivateUser(selectedUserForDeactivate.id, deactivateReason);
      } else {
        await rejectUser(selectedUserForDeactivate.id, deactivateReason);
      }
      setActionSuccess(`Akun ${selectedUserForDeactivate.name} telah dinonaktifkan.`);
      setSelectedUserForDeactivate(null);
    } catch (e) {
      setActionError(e.message || 'Gagal menonaktifkan akun');
    }
  };

  if (!isPimpinan) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center max-w-lg mx-auto my-12 space-y-3">
        <div className="w-12 h-12 rounded-full bg-red-50 text-red-600 flex items-center justify-center mx-auto">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <h3 className="text-base font-extrabold text-slate-900">Akses Terbatas Pimpinan DPM</h3>
        <p className="text-xs text-slate-500 leading-relaxed">
          Panel verifikasi dan persetujuan akun pengurus hanya dapat diakses oleh Ketua Umum dan Wakil Ketua DPM FASILKOM UMB.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* 1. Header Ringkas Berstandar DPM */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 border border-slate-200/80 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#8B1015]" />
              <p className="text-xs font-bold text-[#8B1015] uppercase tracking-wider">
                Otoritas Pimpinan Legislatif
              </p>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Persetujuan &amp; Manajemen Anggota DPM
            </h1>
            <p className="text-xs text-slate-500 leading-relaxed max-w-2xl">
              Verifikasi permohonan pendaftaran calon fungsionaris baru dan kelola siklus penempatan komisi secara akuntabel.
            </p>
          </div>

          <button
            type="button"
            onClick={handleManualSync}
            disabled={isSyncing}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold transition active:scale-95 cursor-pointer shadow-2xs touch-manipulation disabled:opacity-60 shrink-0 self-start md:self-center"
            title="Sinkronkan data permohonan dari database"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-red-600' : 'text-slate-400'}`} />
            <span>{isSyncing ? 'Menyinkronkan...' : 'Segarkan Data'}</span>
          </button>
        </div>
      </div>

      {/* 2. Ringkasan Metrik Pengurus (Layout Grid Standar DPM) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] sm:text-[11px] uppercase font-bold text-slate-400 block tracking-wider">
              Permohonan Masuk
            </span>
            <span className="text-xl sm:text-2xl font-black text-[#8B1015] tabular-nums mt-1 block">
              {pendingUsers.length} Permohonan
            </span>
            <span className="text-xs text-slate-400 mt-0.5 block">
              {pendingUsers.length > 0 ? 'Menunggu verifikasi pimpinan dewan' : 'Tidak ada permohonan tertunda'}
            </span>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-red-50 text-[#8B1015] flex items-center justify-center shrink-0 border border-red-100/80">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between">
          <div>
            <span className="text-[10px] sm:text-[11px] uppercase font-bold text-slate-400 block tracking-wider">
              Pengurus Aktif
            </span>
            <span className="text-xl sm:text-2xl font-black text-slate-900 tabular-nums mt-1 block">
              {activeUsers.length} Pengurus DPM
            </span>
            <span className="text-xs text-slate-400 mt-0.5 block">
              Fungsionaris terdaftar periode aktif
            </span>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0 border border-slate-200/80">
            <ShieldCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Banner Notifikasi Umpan Balik */}
      {actionSuccess && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs flex items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-2 font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
          <button 
            type="button" 
            onClick={() => setActionSuccess('')} 
            className="text-emerald-700 hover:text-emerald-900 text-xs font-bold"
          >
            Tutup
          </button>
        </div>
      )}

      {actionError && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-900 text-xs flex items-center justify-between gap-3 animate-in fade-in">
          <div className="flex items-center gap-2 font-medium">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button 
            type="button" 
            onClick={() => setActionError('')} 
            className="text-red-700 hover:text-red-900 text-xs font-bold"
          >
            Tutup
          </button>
        </div>
      )}

      {/* 2. Tab Navigasi Minimalis */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="flex items-center gap-2 px-5 sm:px-6 border-b border-slate-100 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('pending')}
            className={`flex items-center gap-2.5 py-4 text-xs sm:text-sm font-bold border-b-2 transition cursor-pointer select-none whitespace-nowrap ${
              activeTab === 'pending'
                ? 'border-[#8B1015] text-[#8B1015]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Permohonan Baru</span>
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
              pendingUsers.length > 0
                ? 'bg-red-50 text-red-700 border border-red-200'
                : 'bg-slate-100 text-slate-600'
            }`}>
              {pendingUsers.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('active')}
            className={`flex items-center gap-2.5 py-4 text-xs sm:text-sm font-bold border-b-2 transition cursor-pointer select-none whitespace-nowrap ${
              activeTab === 'active'
                ? 'border-[#8B1015] text-[#8B1015]'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Direktori Pengurus Aktif</span>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600">
              {activeUsers.length}
            </span>
          </button>
        </div>

        {/* 3. Isi Tab 1: Permohonan Masuk (Pending) */}
        {activeTab === 'pending' && (
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                Daftar Registrasi Calon Pengurus
              </h2>
              <span className="text-xs text-slate-400 font-medium">
                {pendingUsers.length} antrean verifikasi
              </span>
            </div>

            {pendingUsers.length === 0 ? (
              <div className="p-10 sm:p-12 text-center bg-slate-50/70 rounded-2xl border border-slate-200/80 space-y-3">
                <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
                <h3 className="text-sm font-bold text-slate-800">Semua Permohonan Telah Ditinjau</h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  Tidak ada calon fungsionaris yang menunggu persetujuan saat ini. Akun baru yang mendaftar melalui formulir registrasi pengurus akan otomatis muncul di sini.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={handleCreateMock}
                    className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-[#8B1015] text-white text-xs font-bold transition active:scale-95 cursor-pointer shadow-xs touch-manipulation"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Buat Data Uji Calon Pengurus (Testing)</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {pendingUsers.map((user) => {
                  const roleBadge = getRoleBadge(user.role || user.commission_choice);
                  const gmailAddress = user.email || user.gmail || `${user.username}@gmail.com`;

                  return (
                    <div 
                      key={user.id} 
                      className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs hover:border-[#8B1015]/40 transition space-y-3.5 flex flex-col justify-between"
                    >
                      <div className="space-y-3">
                        {/* Header Kartu: Status & Tanggal */}
                        <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-100">
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md font-bold text-[10px] bg-amber-50 text-amber-800 border border-amber-200">
                            <Clock className="w-3 h-3 text-amber-600" />
                            <span>Menunggu Approval</span>
                          </span>
                          <span className="text-slate-400 text-[11px] flex items-center gap-1 font-medium">
                            <Calendar className="w-3 h-3" />
                            {user.createdAt ? new Date(user.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }) : 'Baru saja'}
                          </span>
                        </div>

                        {/* Nama & NIM */}
                        <div>
                          <h4 className="font-extrabold text-sm sm:text-base text-slate-900 leading-snug">
                            {user.name}
                          </h4>
                          <p className="text-xs font-mono font-semibold text-slate-500 mt-0.5">
                            NIM: {user.nim || '-'}
                          </p>
                        </div>

                        {/* Kontak & Prodi */}
                        <div className="space-y-1.5 text-xs text-slate-600 bg-slate-50/80 p-3 rounded-xl border border-slate-200/60">
                          <div className="flex items-center gap-2 truncate">
                            <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate font-medium">{gmailAddress}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 font-medium">
                            Prodi: <strong className="text-slate-700">{user.prodi || 'Fakultas Ilmu Komputer'}</strong>
                          </div>
                          <div className="text-[11px] text-slate-500 font-medium">
                            Komisi Pilihan: <strong className="text-[#8B1015]">{roleBadge.label}</strong>
                          </div>
                        </div>
                      </div>

                      {/* Tombol Aksi Pimpinan */}
                      <div className="pt-2.5 border-t border-slate-100 grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenRejectModal(user)}
                          className="min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 touch-manipulation"
                        >
                          <UserX className="w-4 h-4 text-slate-400" />
                          <span>Tolak</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenApproveModal(user)}
                          className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-950 hover:bg-[#8B1015] text-white text-xs font-bold transition active:scale-95 cursor-pointer shadow-xs flex items-center justify-center gap-1.5 touch-manipulation"
                        >
                          <UserCheck className="w-4 h-4 text-white" />
                          <span>Setujui</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* 4. Isi Tab 2: Direktori Pengurus Aktif */}
        {activeTab === 'active' && (
          <div className="p-5 sm:p-6 space-y-4">
            {/* Filter & Search Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama, NIM, atau Gmail fungsionaris..."
                  className="w-full h-10 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-900 focus:bg-white transition"
                />
              </div>

              {/* Filter Komisi */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-400 shrink-0">Komisi:</span>
                <select
                  value={selectedKomisiFilter}
                  onChange={(e) => setSelectedKomisiFilter(e.target.value)}
                  className="h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-1 focus:ring-slate-900 transition cursor-pointer"
                >
                  <option value="all">Semua Komisi &amp; BPH</option>
                  <option value="ketua">Pimpinan Utama</option>
                  <option value="sekretaris">Sekretariat</option>
                  <option value="bendahara">Bendahara</option>
                  <option value="komisi_keuangan">Komisi Keuangan</option>
                  <option value="komisi_pengawasan">Komisi Pengawasan</option>
                  <option value="komisi_kominfo">Komisi Kominfo</option>
                </select>
              </div>
            </div>

            {/* Grid Pengurus Aktif */}
            {filteredActiveUsers.length === 0 ? (
              <div className="p-8 text-center bg-slate-50/70 rounded-2xl border border-slate-200/80">
                <p className="text-xs text-slate-500 font-medium">Tidak ada data fungsionaris yang cocok dengan pencarian.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredActiveUsers.map((user) => {
                  const roleBadge = getRoleBadge(user.role);
                  const isSelf = user.id === currentUser?.id;

                  return (
                    <div 
                      key={user.id} 
                      className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-2xs hover:border-slate-300 transition space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${roleBadge.style}`}>
                            {roleBadge.label}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                            <span>Aktif</span>
                          </span>
                        </div>

                        <div>
                          <h4 className="font-extrabold text-sm sm:text-base text-slate-900 leading-snug">
                            {user.name}
                          </h4>
                          <p className="text-xs font-mono font-medium text-slate-400 mt-0.5">
                            NIM: {user.nim || '-'}
                          </p>
                        </div>

                        <div className="text-xs text-slate-500 truncate font-medium">
                          {user.email || user.gmail || `${user.username}@gmail.com`}
                        </div>
                      </div>

                      {/* Tombol Manajemen Jabatan Pimpinan */}
                      {!isSelf && (
                        <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleOpenMutasiModal(user)}
                            className="inline-flex items-center justify-center min-h-[40px] px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-[11px] font-bold text-slate-700 transition cursor-pointer touch-manipulation flex-1 gap-1.5"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5 text-slate-400" />
                            <span>Mutasi Komisi</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenDeactivateModal(user)}
                            className="inline-flex items-center justify-center min-h-[40px] px-3 py-2 rounded-xl border border-red-100 bg-red-50/60 hover:bg-red-50 text-[11px] font-bold text-red-700 transition cursor-pointer touch-manipulation flex-1 gap-1.5"
                          >
                            <UserX className="w-3.5 h-3.5 text-red-500" />
                            <span>Nonaktifkan</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 5. Modal Persetujuan (Approval Modal) */}
      {selectedUserForApproval && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-slate-950 text-white flex items-center justify-center font-bold">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm">Persetujuan Akun Pengurus</h3>
                  <p className="text-[11px] text-slate-500">Tentukan penetapan komisi definitif</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setSelectedUserForApproval(null)} 
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                <span className="text-[10px] uppercase font-bold text-slate-400">Calon Fungsionaris</span>
                <p className="font-extrabold text-slate-900 text-sm">{selectedUserForApproval.name}</p>
                <p className="text-slate-500 font-mono text-[11px]">NIM: {selectedUserForApproval.nim || '-'}</p>
                <p className="text-slate-500">{selectedUserForApproval.email || selectedUserForApproval.gmail}</p>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-800 block">
                  Penempatan Komisi Definitif
                </label>
                <p className="text-[11px] text-slate-400">
                  Pilihan calon saat mendaftar: <strong className="text-slate-700">{getRoleBadge(selectedUserForApproval.role || selectedUserForApproval.commission_choice).label}</strong>. Pimpinan dapat mengalihkan jika formasi penuh.
                </p>
                <div className="relative">
                  <select
                    value={approvalRole}
                    onChange={(e) => setApprovalRole(e.target.value)}
                    className="w-full h-11 pl-3.5 pr-11 rounded-xl border border-slate-200 bg-white font-bold text-slate-900 text-xs focus:outline-none focus:ring-1 focus:ring-slate-950 cursor-pointer appearance-none"
                  >
                    {KOMISI_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedUserForApproval(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-100 transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmApprove}
                className="px-4 py-2 rounded-xl bg-slate-950 hover:bg-[#8B1015] text-white font-bold text-xs shadow-xs transition active:scale-95 cursor-pointer"
              >
                Aktifkan Akun Pengurus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. Modal Penolakan (Reject Modal) */}
      {selectedUserForReject && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-red-100 text-red-700 flex items-center justify-center font-bold">
                  <UserX className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm">Tolak Permohonan Akun</h3>
                  <p className="text-[11px] text-slate-500">Berikan alasan resmi penolakan</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setSelectedUserForReject(null)} 
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <p className="text-slate-600 leading-relaxed">
                Anda akan menolak permohonan pendaftaran <strong className="text-slate-900">{selectedUserForReject.name}</strong>. Calon anggota dapat membaca catatan ini saat mencoba login dan memiliki opsi untuk mendaftar ulang.
              </p>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-800 block">
                  Alasan Penolakan dari Pimpinan DPM
                </label>
                <textarea
                  rows={3}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-red-600 transition"
                  placeholder="Contoh: NIM tidak tercatat aktif di semester berjalan atau kuota komisi telah terpenuhi."
                />
              </div>

              {/* Template Cepat Alasan */}
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Template Alasan Cepat:</span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRejectionReason('Formasi komisi yang diajukan telah terpenuhi sesuai kuota sidang.')}
                    className="px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-[10px] font-semibold text-slate-700 transition"
                  >
                    Kuota Komisi Penuh
                  </button>
                  <button
                    type="button"
                    onClick={() => setRejectionReason('NIM mahasiswa belum terverifikasi aktif pada pangkalan data Fasilkom.')}
                    className="px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-[10px] font-semibold text-slate-700 transition"
                  >
                    NIM Belum Terverifikasi
                  </button>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedUserForReject(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-100 transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-xs transition active:scale-95 cursor-pointer"
              >
                Konfirmasi Penolakan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 7. Modal Mutasi Komisi */}
      {selectedUserForMutasi && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-slate-100 text-slate-800 flex items-center justify-center font-bold">
                  <ArrowRightLeft className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm">Mutasi Komisi Fungsionaris</h3>
                  <p className="text-[11px] text-slate-500">Pindahkan penempatan kerja pengurus</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setSelectedUserForMutasi(null)} 
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <p className="text-slate-600">
                Pindahkan penempatan komisi untuk <strong className="text-slate-900">{selectedUserForMutasi.name}</strong>. Hak akses sistem akan otomatis disesuaikan dengan komisi baru.
              </p>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-800 block">Pilih Komisi Baru</label>
                <div className="relative">
                  <select
                    value={mutasiRole}
                    onChange={(e) => setMutasiRole(e.target.value)}
                    className="w-full h-11 pl-3.5 pr-11 rounded-xl border border-slate-200 bg-white font-bold text-slate-900 text-xs focus:outline-none focus:ring-1 focus:ring-slate-950 cursor-pointer appearance-none"
                  >
                    {KOMISI_OPTIONS.map(opt => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-4 h-4 text-slate-400 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedUserForMutasi(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-100 transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmMutasi}
                className="px-4 py-2 rounded-xl bg-slate-950 hover:bg-[#8B1015] text-white font-bold text-xs shadow-xs transition active:scale-95 cursor-pointer"
              >
                Simpan Mutasi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. Modal Nonaktifkan Akun */}
      {selectedUserForDeactivate && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-red-100 text-red-700 flex items-center justify-center font-bold">
                  <UserX className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm">Nonaktifkan Akun Pengurus</h3>
                  <p className="text-[11px] text-slate-500">Demisioner atau status cuti fungsionaris</p>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setSelectedUserForDeactivate(null)} 
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <p className="text-slate-600 leading-relaxed">
                Akun milik <strong className="text-slate-900">{selectedUserForDeactivate.name}</strong> akan dinonaktifkan sehingga tidak dapat lagi mengakses berkas dan workspace internal DPM.
              </p>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-800 block">Catatan Penonaktifan</label>
                <textarea
                  rows={2}
                  value={deactivateReason}
                  onChange={(e) => setDeactivateReason(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-red-600 transition"
                  placeholder="Contoh: Demisioner akhir periode kepengurusan 2025/2026."
                />
              </div>
            </div>

            <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setSelectedUserForDeactivate(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs hover:bg-slate-100 transition cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDeactivate}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-xs shadow-xs transition active:scale-95 cursor-pointer"
              >
                Nonaktifkan Akun
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
