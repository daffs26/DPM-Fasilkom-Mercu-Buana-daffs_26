import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { 
  INITIAL_ORMAWA, 
  INITIAL_PROKER, 
  INITIAL_SP, 
  INITIAL_ACTIVITY_LOGS, 
  INITIAL_BUDGET_TRANSACTIONS
} from '../data/initialData';
import { INITIAL_USERS } from '@initial-users';

const IS_PUBLIC_APP = import.meta.env.VITE_APP_MODE === 'public';
const IS_DEMO_LOGIN_ENABLED = import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true';
import { INITIAL_TEMPLATES } from '../data/templatesData';
import {
  createLogEntry,
  calculateLpjDeadline,
  checkIsDadakan,
  createDefaultProposal,
  createDefaultLpj
} from './storeHelpers';
import { authService } from '../services/authService';
import { prokerService } from '../services/prokerService';
import { budgetService } from '../services/budgetService';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { canAuditProker } from '../utils/permissions';
import { calculateAuditSummary } from '../utils/auditScoring';

export const useStore = create(
  persist(
    (set, get) => ({
      // State
      ormawas: INITIAL_ORMAWA,
      prokers: INITIAL_PROKER,
      suratPeringatan: INITIAL_SP,
      activityLogs: INITIAL_ACTIVITY_LOGS,
      templates: INITIAL_TEMPLATES,
      budgetTransactions: INITIAL_BUDGET_TRANSACTIONS,
      
      // Workflow State
      deletionRequests: [], // { id, prokerId, prokerTitle, ormawaId, requesterName, reasonCategory, reasonDetails, date, status: 'pending'|'approved'|'rejected', reviewNote }
      notifications: [], // { id, title, message, time, date, type, targetOrmawaId, isRead, linkTab, linkId }
      
      // Auth State (DPM Komisi & Civitas)
      users: INITIAL_USERS,
      currentUser: null, // null means not logged in
      
      // UI State
      activeTab: 'dashboard',
      selectedOrmawaFilter: 'all',
      searchQuery: '',

      // Setters
      setActiveTab: (tab) => set({ activeTab: tab }),
      setSelectedOrmawaFilter: (filter) => set({ selectedOrmawaFilter: filter }),
      setSearchQuery: (query) => set({ searchQuery: query }),

      // Auth Methods
      login: async (identifier, password) => {
        if (IS_PUBLIC_APP) {
          return { success: false, message: 'Portal ini hanya untuk akses transparansi publik.' };
        }
        const clean = (identifier || '').trim().toLowerCase();
        const rawIdentifier = (identifier || '').trim();

        // Fast-path mode demo: langsung login lokal jika cocok akun demo resmi (tanpa tunggu Supabase)
        if (IS_DEMO_LOGIN_ENABLED) {
          const demoMatch = INITIAL_USERS.find((u) =>
            (u.email?.toLowerCase() === clean ||
              u.gmail?.toLowerCase() === clean ||
              u.username?.toLowerCase() === clean ||
              (u.nim && u.nim.trim() === rawIdentifier)) &&
            u.password === password &&
            u.status === 'approved'
          );
          if (demoMatch) {
            const userWithLogin = {
              ...demoMatch,
              lastLogin: demoMatch.lastLogin || '27 September 2026',
            };
            const existsInStore = get().users.some((u) => u.id === demoMatch.id);
            set((state) => ({
              users: existsInStore ? state.users : [...state.users, userWithLogin],
              currentUser: userWithLogin,
              selectedOrmawaFilter: 'all',
              activeTab: 'dashboard',
            }));
            return { success: true };
          }
        }

        if (isSupabaseConfigured) {
          try {
            const res = await authService.login(identifier, password);
            if (res.success) {
              const profile = res.profile;
              const mappedUser = {
                id: profile.id,
                name: profile.name,
                username: profile.username,
                nim: profile.nim,
                role: profile.role,
                ormawaId: profile.ormawa_id || 'dpm',
                status: profile.status,
                isViewer: profile.role === 'civitas',
                lastLogin: profile.last_login || '27 September 2026'
              };
              set({ currentUser: mappedUser, selectedOrmawaFilter: 'all' });
              return { success: true };
            }

            // Jika ada pesan spesifik dari sistem autentikasi (misal status pending, ditolak, atau sandi salah)
            if (res?.message && !res.fallback) {
              return {
                success: false,
                status: res.status,
                reason: res.reason,
                rateLimited: res.rateLimited,
                message: res.message,
              };
            }
          } catch (e) {
            console.warn('[useStore] Supabase login error:', e);
          }
        }

        // Jika mode demo mati dan Supabase aktif, wajib autentikasi via Supabase Auth (tanpa fallback lokal)
        if (!IS_DEMO_LOGIN_ENABLED && isSupabaseConfigured) {
          return { success: false, message: 'Gagal login. Periksa alamat Gmail/NIM dan kata sandi Anda.' };
        }

        // Validasi Akun Pengurus (Lokal / Fallback termasuk akun demo bawaan)
        const findMatchingUser = (list) => list.find(u =>
          (u.email?.toLowerCase() === clean ||
           u.gmail?.toLowerCase() === clean ||
           u.username?.toLowerCase() === clean ||
           (u.nim && u.nim.trim() === rawIdentifier))
        );
        const user = findMatchingUser(get().users) || findMatchingUser(INITIAL_USERS);

        if (user) {
          if (user.password !== password) {
            return { success: false, message: 'Kata sandi tidak sesuai.' };
          }

          if (user.status === 'pending') {
            return { 
              success: false, 
              message: 'Akun Anda masih dalam antrean verifikasi dan persetujuan pimpinan DPM. Silakan hubungi Sekretariat DPM untuk aktivasi.' 
            };
          }

          if (user.status === 'rejected') {
            return { 
              success: false, 
              message: `Pengajuan akun Anda ditolak oleh Pimpinan DPM.${user.rejectionReason ? ` Catatan: ${user.rejectionReason}` : ''}` 
            };
          }

          if (user.status === 'approved') {
            const userWithLogin = {
              ...user,
              lastLogin: user.lastLogin || '27 September 2026'
            };
            set({ currentUser: userWithLogin, selectedOrmawaFilter: 'all' });
            return { success: true };
          }
        }

        return { success: false, message: 'Gmail atau NIM belum terdaftar sebagai pengurus DPM.' };
      },

      // Direct Login khusus akun komisi DPM (mode demo)
      directLogin: (identifier) => {
        if (IS_PUBLIC_APP || !IS_DEMO_LOGIN_ENABLED) {
          return { success: false, message: 'Akses demo tidak tersedia pada lingkungan ini.' };
        }
        const clean = (identifier || '').trim().toLowerCase();
        const raw = (identifier || '').trim();
        const findApproved = (list) => list.find(u =>
          (u.email?.toLowerCase() === clean ||
           u.gmail?.toLowerCase() === clean ||
           u.username?.toLowerCase() === clean ||
           (u.nim && u.nim.trim() === raw)) &&
          u.status === 'approved'
        );
        const user = findApproved(get().users) || findApproved(INITIAL_USERS);
        if (user) {
          const userWithLogin = {
            ...user,
            lastLogin: user.lastLogin || '27 September 2026'
          };
          const existsInStore = get().users.some(u => u.id === user.id);
          set((state) => ({
            users: existsInStore ? state.users : [...state.users, userWithLogin],
            currentUser: userWithLogin,
            selectedOrmawaFilter: 'all',
            activeTab: 'dashboard'
          }));
          return { success: true, user: userWithLogin };
        }
        return { success: false, message: `Akun komisi ${identifier} tidak ditemukan.` };
      },

      // Akses Civitas Akademik / Umum (Mode Transparansi & Pelihat Publik)
      loginAsCivitas: () => {
        const civitasUser = {
          id: 'civitas-public',
          name: 'Civitas Akademik UMB',
          username: 'civitas_umb',
          role: 'civitas',
          ormawaId: 'dpm',
          isViewer: true,
          lastLogin: '07 Oktober 2026'
        };
        set({ currentUser: civitasUser, selectedOrmawaFilter: 'all', activeTab: 'dashboard' });
        return { success: true };
      },

      // Kompatibilitas alias untuk loginAsGuest
      loginAsGuest: () => {
        return get().loginAsCivitas();
      },

      logout: async () => {
        if (isSupabaseConfigured) {
          await authService.logout();
        }
        set({ currentUser: null, activeTab: 'dashboard', selectedOrmawaFilter: 'all' });
      },

      updateUserProfile: (userId, updatedData) => {
        set((state) => {
          const updatedUsers = state.users.map(u => u.id === userId ? { ...u, ...updatedData } : u);
          const updatedCurrentUser = state.currentUser?.id === userId ? { ...state.currentUser, ...updatedData } : state.currentUser;
          return {
            users: updatedUsers,
            currentUser: updatedCurrentUser
          };
        });
        return { success: true };
      },

      changeUserPassword: async (userId, oldPassword, newPassword) => {
        const user = get().users.find(u => u.id === userId);
        if (!user) return { success: false, message: 'Pengguna tidak ditemukan.' };
        if (user.password && user.password !== oldPassword) {
          return { success: false, message: 'Password saat ini salah.' };
        }
        if (!newPassword || newPassword.length < 6) {
          return { success: false, message: 'Password baru minimal 6 karakter.' };
        }

        if (isSupabaseConfigured) {
          try {
            await supabase.auth.updateUser({ password: newPassword });
          } catch (e) {
            console.warn('[useStore] Supabase auth password update warning:', e);
          }
        }

        set((state) => {
          const updatedUsers = state.users.map(u => u.id === userId ? { ...u, password: newPassword } : u);
          const updatedCurrentUser = state.currentUser?.id === userId ? { ...state.currentUser, password: newPassword } : state.currentUser;
          return {
            users: updatedUsers,
            currentUser: updatedCurrentUser
          };
        });
        return { success: true, message: 'Password berhasil diperbarui!' };
      },

      // Verifikasi Identitas Pengurus untuk Lupa Password
      verifyResetIdentity: async (nim, email) => {
        const cleanNim = (nim || '').trim();
        const cleanEmail = (email || '').toLowerCase().trim();

        if (isSupabaseConfigured) {
          const res = await authService.verifyResetIdentity(cleanNim, cleanEmail);
          if (!res.fallback) {
            return res;
          }
        }

        // Cek lokal di store
        const user = get().users.find(u => 
          u.nim === cleanNim && 
          ((u.email && u.email.toLowerCase() === cleanEmail) || (u.gmail && u.gmail.toLowerCase() === cleanEmail))
        );

        if (!user) {
          return { success: false, message: 'Kombinasi NIM dan Alamat Gmail tidak cocok dengan data pengurus terdaftar.' };
        }

        if (user.status === 'rejected') {
          return {
            success: false,
            status: 'rejected',
            message: `Akun ini ditolak oleh Pimpinan DPM. Alasan: ${user.rejectionReason || 'Tidak memenuhi kriteria.'}`
          };
        }

        return {
          success: true,
          name: user.name,
          nim: user.nim,
          email: user.email || user.gmail,
          role: user.role,
          status: user.status
        };
      },

      // Reset Kata Sandi Baru Pengurus (Self-Service Reset Password)
      resetPassword: async ({ nim, email, newPassword }) => {
        const cleanNim = (nim || '').trim();
        const cleanEmail = (email || '').toLowerCase().trim();

        let apiRes = null;
        if (isSupabaseConfigured) {
          apiRes = await authService.resetPassword({ nim: cleanNim, email: cleanEmail, newPassword });
          if (!apiRes.success) {
            return apiRes;
          }
        }

        // Sinkronisasi kata sandi di local store
        set((state) => ({
          users: state.users.map(u => {
            const matchesNim = u.nim === cleanNim;
            const matchesEmail = (u.email && u.email.toLowerCase() === cleanEmail) || 
                                 (u.gmail && u.gmail.toLowerCase() === cleanEmail);
            if (matchesNim || matchesEmail) {
              return { ...u, password: newPassword };
            }
            return u;
          })
        }));

        return apiRes || { success: true, message: 'Kata sandi berhasil diperbarui! Silakan masuk dengan kata sandi baru Anda.' };
      },

      // Registrasi Pengurus DPM Resmi (Enterprise Approval Workflow via Gmail & NIM)
      register: async (...args) => {
        let name, nim, ormawaId = 'dpm', role, email, gmail, username, password;
        if (typeof args[0] === 'object' && args[0] !== null) {
          ({ name, nim, ormawaId = 'dpm', role, email, gmail, username, password } = args[0]);
        } else if (args.length >= 5) {
          [name, nim, ormawaId, role, email, password] = args;
        } else if (args.length === 4) {
          [name, nim, role, password] = args;
        } else {
          [name, nim, role, username, password] = args;
        }

        const cleanEmail = (email || gmail || username || '').toLowerCase().trim();
        const cleanNim = (nim || '').trim();
        const cleanUser = cleanEmail.includes('@') ? cleanEmail.split('@')[0] : (username || cleanNim).toLowerCase();

        let supabaseAccount = null;
        if (isSupabaseConfigured) {
          const res = await authService.register({ 
            name, 
            nim: cleanNim, 
            ormawaId, 
            role, 
            email: cleanEmail, 
            username: cleanUser, 
            password
          });
          if (!res.success) {
            return { success: false, message: res.message };
          }
          supabaseAccount = res;
        }

        // Fallback lokal & validasi keunikan
        if (!isSupabaseConfigured) {
          if (cleanEmail) {
            const emailExists = get().users.find(u => 
              (u.email && u.email.toLowerCase() === cleanEmail) || 
              (u.gmail && u.gmail.toLowerCase() === cleanEmail)
            );
            if (emailExists) {
              return { success: false, message: 'Alamat Gmail ini sudah terdaftar pada akun lain.' };
            }
          }

          if (cleanNim) {
            const nimExists = get().users.find(u => u.nim === cleanNim);
            if (nimExists) {
              return { success: false, message: 'NIM ini sudah terdaftar pada akun lain. 1 NIM hanya dapat digunakan untuk 1 akun pengurus.' };
            }
          }
        }

        const newAccount = {
          id: supabaseAccount?.id || `user-${Date.now()}`,
          name: name.trim(),
          nim: cleanNim,
          email: cleanEmail,
          gmail: cleanEmail,
          ormawaId: 'dpm',
          role: role || 'anggota',
          username: cleanUser,
          password,
          status: 'pending',
          createdAt: new Date().toISOString()
        };

        const newNotif = {
          id: `notif-${Date.now()}`,
          title: 'Pengajuan Akun Pengurus Baru',
          message: `${name.trim()} (${cleanNim} - ${cleanEmail}) telah mengajukan permohonan akun pengurus DPM. Menunggu verifikasi pimpinan.`,
          time: 'Baru saja',
          date: get().getFormattedDate ? get().getFormattedDate() : new Date().toLocaleDateString('id-ID'),
          type: 'account_pending',
          targetOrmawaId: 'dpm',
          isRead: false,
          linkTab: 'persetujuan'
        };

        set((state) => ({
          users: [
            ...(state.users || []).filter(u => 
              (cleanEmail ? (u.email?.toLowerCase() !== cleanEmail && u.gmail?.toLowerCase() !== cleanEmail) : true) &&
              (cleanNim ? (u.nim !== cleanNim) : true)
            ),
            newAccount
          ],
          notifications: [newNotif, ...(state.notifications || [])]
        }));

        return { 
          success: true, 
          status: 'pending',
          data: supabaseAccount || newAccount,
          message: 'Pengajuan pendaftaran berhasil dikirim. Akun Anda sedang menunggu verifikasi dan persetujuan Pimpinan DPM FASILKOM.' 
        };
      },

      // Persetujuan akun & penetapan jabatan oleh Pimpinan DPM
      approveUser: async (userId, assignedRole) => {
        const targetUser = get().users.find(u => u.id === userId);
        const pimpinanName = get().currentUser?.name || 'Pimpinan DPM';

        if (isSupabaseConfigured) {
          await authService.approveUser(userId, assignedRole);
        }

        const logEntry = {
          id: `log-${Date.now()}`,
          title: 'Verifikasi & Aktivasi Akun Pengurus',
          message: `${pimpinanName} menyetujui akun ${targetUser?.name || 'Anggota'} dan menetapkan formasi ke ${(assignedRole || targetUser?.role || '').replace('_', ' ')}.`,
          date: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
          time: 'Baru saja',
          type: 'user_approved',
          actor: pimpinanName,
          targetOrmawaId: 'dpm'
        };

        set((state) => ({
          users: state.users.map((u) => {
            if (u.id === userId) {
              return {
                ...u,
                status: 'approved',
                role: assignedRole || u.role
              };
            }
            return u;
          }),
          activityLogs: [logEntry, ...(state.activityLogs || [])]
        }));
        return { success: true, message: 'Akun berhasil disetujui dan diaktifkan.' };
      },

      // Penolakan akun oleh Pimpinan DPM
      rejectUser: async (userId, reason = 'Tidak memenuhi kriteria') => {
        const targetUser = get().users.find(u => u.id === userId);
        const pimpinanName = get().currentUser?.name || 'Pimpinan DPM';

        if (isSupabaseConfigured) {
          await authService.rejectUser(userId, reason);
        }

        const logEntry = {
          id: `log-${Date.now()}`,
          title: 'Penolakan Permohonan Akun Pengurus',
          message: `${pimpinanName} menolak permohonan akun ${targetUser?.name || 'Pendaftar'}. Alasan: ${reason}.`,
          date: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
          time: 'Baru saja',
          type: 'user_rejected',
          actor: pimpinanName,
          targetOrmawaId: 'dpm'
        };

        set((state) => ({
          users: state.users.map((u) => {
            if (u.id === userId) {
              return {
                ...u,
                status: 'rejected',
                rejectionReason: reason
              };
            }
            return u;
          }),
          activityLogs: [logEntry, ...(state.activityLogs || [])]
        }));
        return { success: true, message: 'Permohonan akun telah ditolak.' };
      },

      // Mutasi Komisi Pengurus Aktif oleh Pimpinan DPM
      mutateUserRole: async (userId, newRole) => {
        const targetUser = get().users.find(u => u.id === userId);
        const pimpinanName = get().currentUser?.name || 'Pimpinan DPM';

        if (isSupabaseConfigured) {
          await authService.approveUser(userId, newRole);
        }

        const logEntry = {
          id: `log-${Date.now()}`,
          title: 'Mutasi Penempatan Komisi DPM',
          message: `${pimpinanName} memutasi jabatan ${targetUser?.name || 'Pengurus'} menjadi ${(newRole || '').replace('_', ' ')}.`,
          date: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
          time: 'Baru saja',
          type: 'user_mutated',
          actor: pimpinanName,
          targetOrmawaId: 'dpm'
        };

        set((state) => ({
          users: state.users.map((u) => {
            if (u.id === userId) {
              return {
                ...u,
                role: newRole
              };
            }
            return u;
          }),
          activityLogs: [logEntry, ...(state.activityLogs || [])]
        }));
        return { success: true, message: 'Jabatan pengurus berhasil dimutasi.' };
      },

      // Nonaktifkan Akun Pengurus Aktif (Demisioner / Cuti)
      deactivateUser: async (userId, reason = 'Demisioner akhir masa jabatan') => {
        const targetUser = get().users.find(u => u.id === userId);
        const pimpinanName = get().currentUser?.name || 'Pimpinan DPM';

        if (isSupabaseConfigured) {
          await authService.rejectUser(userId, reason);
        }

        const logEntry = {
          id: `log-${Date.now()}`,
          title: 'Penonaktifan Akun Pengurus DPM',
          message: `${pimpinanName} menonaktifkan akun ${targetUser?.name || 'Pengurus'}. Catatan: ${reason}.`,
          date: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
          time: 'Baru saja',
          type: 'user_deactivated',
          actor: pimpinanName,
          targetOrmawaId: 'dpm'
        };

        set((state) => ({
          users: state.users.map((u) => {
            if (u.id === userId) {
              return {
                ...u,
                status: 'rejected',
                rejectionReason: reason
              };
            }
            return u;
          }),
          activityLogs: [logEntry, ...(state.activityLogs || [])]
        }));
        return { success: true, message: 'Akun pengurus telah dinonaktifkan.' };
      },

      // Reset password pengurus oleh Pimpinan/Sekretariat DPM
      adminResetPassword: async (userId, newPassword) => {
        if (isSupabaseConfigured) {
          await authService.resetPasswordByAdmin(userId, newPassword);
        }
        set((state) => ({
          users: state.users.map((u) => {
            if (u.id === userId) {
              return {
                ...u,
                password: newPassword
              };
            }
            return u;
          })
        }));
        return { success: true, message: 'Kata sandi berhasil direset oleh pimpinan.' };
      },

      // Sinkronisasi data pengguna dari Supabase profiles ke store
      syncUsers: async () => {
        if (!isSupabaseConfigured || !supabase) return;
        try {
          const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .order('created_at', { ascending: false });

          if (!error && Array.isArray(data) && data.length > 0) {
            set((state) => {
              const userMap = new Map();
              (state.users || []).forEach(u => userMap.set(u.id, u));
              data.forEach(p => {
                const existing = userMap.get(p.id) || Array.from(userMap.values()).find(u => (u.nim && u.nim === p.nim) || (u.email && u.email.toLowerCase() === p.email?.toLowerCase()));
                const mappedUser = {
                  id: p.id,
                  name: p.name || existing?.name || p.username,
                  nim: p.nim || existing?.nim,
                  email: p.email || existing?.email,
                  gmail: p.email || existing?.gmail,
                  username: p.username || existing?.username,
                  role: p.role || existing?.role || 'anggota',
                  commission_choice: p.role || existing?.role,
                  prodi: p.prodi || existing?.prodi || 'Fakultas Ilmu Komputer',
                  ormawaId: p.ormawa_id || 'dpm',
                  status: p.status || 'pending',
                  rejectionReason: p.rejection_reason || existing?.rejectionReason,
                  createdAt: p.created_at || existing?.createdAt,
                  lastLogin: p.last_login || existing?.lastLogin
                };
                if (existing) {
                  userMap.set(existing.id, { ...existing, ...mappedUser });
                } else {
                  userMap.set(p.id, mappedUser);
                }
              });
              return { users: Array.from(userMap.values()) };
            });
          }
        } catch (err) {
          console.warn('[useStore] syncUsers error:', err);
        }
      },

      // Sinkronisasi data Program Kerja dari Supabase proker ke store
      syncProkers: async () => {
        if (!isSupabaseConfigured) return;
        try {
          const cloudProkers = await prokerService.getProkers();
          if (Array.isArray(cloudProkers)) {
            const validIds = new Set(cloudProkers.map(p => p.id));
            set((state) => {
              const filteredLogs = (state.activityLogs || []).filter((log) => {
                const isProkerLog =
                  log?.type &&
                  (log.type.startsWith('proker_') ||
                    log.type.startsWith('proposal_') ||
                    log.type.startsWith('lpj_'));
                if (!isProkerLog) return true;
                if (!log.prokerId) return true;
                return validIds.has(log.prokerId);
              });
              const count = filteredLogs.filter(
                (l) =>
                  l.type &&
                  (l.type.startsWith('proker_') ||
                    l.type.startsWith('proposal_') ||
                    l.type.startsWith('lpj_'))
              ).length;
              return {
                prokers: cloudProkers,
                activityLogs: filteredLogs,
                lastReadHistoryCount: Math.min(state.lastReadHistoryCount || 0, count),
              };
            });
          }
        } catch (err) {
          console.warn('[useStore] syncProkers error:', err);
        }
      },

      // Sinkronisasi data Pagu & Serapan Ormawa dari Supabase ke store
      syncOrmawas: async () => {
        if (!isSupabaseConfigured) return;
        try {
          const cloudOrmawas = await budgetService.getOrmawaBudget();
          if (Array.isArray(cloudOrmawas) && cloudOrmawas.length > 0) {
            set((state) => ({
              ormawas: state.ormawas.map((o) => {
                const cloud = cloudOrmawas.find((c) => c.id === o.id);
                if (!cloud) return o;
                const cloudPagu = Number(cloud.pagu_anggaran);
                const cloudSerapan = Number(cloud.serapan_anggaran);
                return {
                  ...o,
                  // Pertahankan pagu resmi default bila database belum menjalankan migrasi pagu (masih 0)
                  paguAnggaran: cloudPagu > 0 ? cloudPagu : o.paguAnggaran,
                  serapanAnggaran: Number.isFinite(cloudSerapan) ? cloudSerapan : o.serapanAnggaran
                };
              })
            }));
          }
        } catch (err) {
          console.warn('[useStore] syncOrmawas error:', err);
        }
      },

      // Sinkronisasi data Transaksi Kas / Anggaran dari Supabase ke store
      syncBudgetTransactions: async () => {
        if (!isSupabaseConfigured) return;
        try {
          const cloudTxs = await budgetService.getTransactions();
          if (Array.isArray(cloudTxs)) {
            set((state) => {
              if (cloudTxs.length === 0 && (state.budgetTransactions || []).length === 0) return state;
              const cloudIds = new Set(cloudTxs.map(t => t.id));
              const localUnsynced = (state.budgetTransactions || []).filter(t => !cloudIds.has(t.id));
              return { budgetTransactions: [...cloudTxs, ...localUnsynced] };
            });
          }
        } catch (err) {
          console.warn('[useStore] syncBudgetTransactions error:', err);
        }
      },

      // Helper Uji Coba: Buat data calon pengurus uji coba untuk testing approval di localhost
      addMockPendingUser: (customData = {}) => {
        const id = `test-user-${Date.now()}`;
        const mockNum = Math.floor(1000 + Math.random() * 9000);
        const mockAccount = {
          id,
          name: customData.name || `Calon Pengurus Uji Coba ${mockNum}`,
          nim: customData.nim || `4182201${mockNum}`,
          email: customData.email || `calon.dpm${mockNum}@gmail.com`,
          gmail: customData.email || `calon.dpm${mockNum}@gmail.com`,
          ormawaId: 'dpm',
          role: customData.role || 'komisi_pengawasan',
          commission_choice: customData.role || 'komisi_pengawasan',
          prodi: 'Teknik Informatika',
          username: `calon${mockNum}`,
          password: '123',
          status: 'pending',
          createdAt: new Date().toISOString()
        };

        const newNotif = {
          id: `notif-${Date.now()}`,
          title: 'Pengajuan Akun Pengurus Baru (Testing)',
          message: `${mockAccount.name} (${mockAccount.nim} - ${mockAccount.email}) mendaftar sebagai calon pengurus DPM.`,
          time: 'Baru saja',
          date: get().getFormattedDate ? get().getFormattedDate() : new Date().toLocaleDateString('id-ID'),
          type: 'account_pending',
          targetOrmawaId: 'dpm',
          isRead: false,
          linkTab: 'persetujuan'
        };

        set((state) => ({
          users: [mockAccount, ...(state.users || [])],
          notifications: [newNotif, ...(state.notifications || [])]
        }));
        return { success: true, user: mockAccount };
      },

      // Helper: Format tanggal lokal
      getFormattedDate: (dateObj = new Date()) => {
        return dateObj.toLocaleDateString('id-ID', {
          day: 'numeric',
          month: 'long',
          year: 'numeric'
        });
      },

      // 1. TAMBAH PROKER
      addProker: (newProker) => {
        const id = newProker.id || crypto.randomUUID();
        const todayStr = new Date().toISOString().split('T')[0];
        const { isDadakan } = checkIsDadakan(newProker.startDate, todayStr, 5);
        const lpjDeadline = calculateLpjDeadline(newProker.startDate, newProker.endDate, 30);

        const prokerItem = {
          id,
          ormawaId: newProker.ormawaId,
          createdBy: get().currentUser?.username || get().currentUser?.name || newProker.ormawaId,
          creatorRole: get().currentUser?.role || 'ketua',
          creatorOrmawaId: newProker.ormawaId,
          title: newProker.title,
          divisi: newProker.divisi || 'Umum',
          pic: newProker.pic,
          picContact: newProker.picContact || '-',
          startDate: newProker.startDate,
          endDate: newProker.endDate || newProker.startDate,
          eventDates: Array.isArray(newProker.eventDates) && newProker.eventDates.length > 0 ? newProker.eventDates : null,
          location: newProker.location || 'Kampus Meruya UMB',
          targetAudience: newProker.targetAudience || '',
          targetPeserta: Number(newProker.targetPeserta) || 0,
          realisasiPeserta: 0,
          rab: Number(newProker.rab) || 0,
          realisasiDana: 0,
          description: newProker.description || '',
          tujuan: newProker.tujuan || null,
          kepanitiaan: newProker.kepanitiaan || null,
          rundown: newProker.rundown || null,
          rabBreakdown: newProker.rabBreakdown || null,
          status: newProker.proposal?.fileName ? 'proposal_pending' : 'draft',
          proposal: createDefaultProposal(newProker.proposal, isDadakan, todayStr),
          inspection: null,
          lpj: createDefaultLpj(lpjDeadline),
          otherDocs: newProker.otherDocs || []
        };

        const ormawaName = get().ormawas.find(o => o.id === newProker.ormawaId)?.name || 'Ormawa';

        const newLog = createLogEntry({
          ormawaId: newProker.ormawaId,
          type: 'proker_added',
          title: `Program Kerja Baru Ditambahkan: ${newProker.title}`,
          description: `${ormawaName} mendaftarkan program kerja baru "${newProker.title}". Jadwal: ${newProker.startDate}. Status Proposal: ${prokerItem.proposal.fileName ? (isDadakan ? 'Diunggah di Luar Batas Waktu (< H-5)' : 'Diunggah Memenuhi Batas Waktu (≥ H-5)') : 'Belum Ada Berkas Proposal'}.`,
          actor: (get().currentUser?.name || 'Sistem'),
          prokerTitle: newProker.title,
          prokerId: id,
          formattedDate: get().getFormattedDate()
        });

        set((state) => ({
          prokers: [prokerItem, ...state.prokers],
          activityLogs: [newLog, ...state.activityLogs]
        }));

        // Asinkron simpan ke Supabase Cloud
        if (isSupabaseConfigured) {
          prokerService.createProker(prokerItem, get().currentUser?.username)
            .then(res => {
              if (res && !res.success) {
                console.warn('[useStore] addProker cloud sync warning:', res.message);
              }
            })
            .catch(err => {
              console.warn('[useStore] addProker cloud sync error:', err);
            });
        }

        return prokerItem;
      },

      // HAPUS PROGRAM KERJA (LANGSUNG OLEH DPM)
      deleteProker: (prokerId) => {
        set((state) => {
          const filteredLogs = (state.activityLogs || []).filter(l => l.prokerId !== prokerId);
          const count = filteredLogs.filter(
            (l) =>
              l.type &&
              (l.type.startsWith('proker_') ||
                l.type.startsWith('proposal_') ||
                l.type.startsWith('lpj_'))
          ).length;

          return {
            prokers: state.prokers.filter(p => p.id !== prokerId),
            deletionRequests: state.deletionRequests.filter(r => r.prokerId !== prokerId),
            activityLogs: filteredLogs,
            lastReadHistoryCount: Math.min(state.lastReadHistoryCount || 0, count)
          };
        });

        // Asinkron hapus dari Supabase Cloud
        if (isSupabaseConfigured) {
          prokerService.deleteProker(prokerId).catch(err => {
            console.warn('[useStore] deleteProker cloud sync error:', err);
          });
        }
      },

      // PERMOHONAN HAPUS PROKER OLEH ORMAWA (MENUNGGU ACC DPM)
      requestProkerDeletion: ({ prokerId, reasonCategory, reasonDetails }) => {
        const todayStr = new Date().toISOString().split('T')[0];
        const proker = get().prokers.find(p => p.id === prokerId);
        if (!proker) return { success: false, message: 'Proker tidak ditemukan' };

        const ormawa = get().ormawas.find(o => o.id === proker.ormawaId);
        const ormawaName = ormawa?.name || proker.ormawaId.toUpperCase();
        const requesterName = get().currentUser?.name || 'Pengurus Ormawa';

        const newRequest = {
          id: `delreq-${Date.now()}`,
          prokerId,
          prokerTitle: proker.title,
          ormawaId: proker.ormawaId,
          ormawaName,
          requesterName,
          requesterRole: get().currentUser?.role || 'pengurus',
          reasonCategory: reasonCategory || 'Kendala Lainnya',
          reasonDetails: reasonDetails || 'Permohonan pembatalan proker oleh ormawa.',
          date: todayStr,
          status: 'pending', // 'pending' | 'approved' | 'rejected'
          reviewNote: null,
          reviewedBy: null,
          reviewedDate: null
        };

        const newLog = createLogEntry({
          ormawaId: proker.ormawaId,
          type: 'proker_deletion_requested',
          title: `Permohonan Hapus Proker: ${proker.title}`,
          description: `${requesterName} (${ormawaName}) mengajukan permohonan pembatalan/penghapusan program kerja "${proker.title}". Alasan: [${newRequest.reasonCategory}] ${newRequest.reasonDetails}. Menunggu verifikasi DPM.`,
          actor: requesterName,
          prokerTitle: proker.title,
          prokerId: proker.id,
          formattedDate: get().getFormattedDate()
        });

        const newNotif = {
          id: `notif-${Date.now()}`,
          title: `Permohonan Hapus Proker: ${proker.title}`,
          message: `${ormawaName} mengajukan permohonan pembatalan program kerja "${proker.title}". Alasan: ${newRequest.reasonCategory}.`,
          time: 'Baru saja',
          date: get().getFormattedDate(),
          type: 'deletion_request',
          targetOrmawaId: 'dpm',
          isRead: false,
          linkTab: 'proker',
          linkId: proker.id
        };

        set((state) => ({
          prokers: state.prokers.map(p => p.id === prokerId ? { ...p, deletionPending: true, previousStatus: p.status, status: 'deletion_pending' } : p),
          deletionRequests: [newRequest, ...state.deletionRequests],
          activityLogs: [newLog, ...state.activityLogs],
          notifications: [newNotif, ...state.notifications]
        }));

        return { success: true };
      },

      // ACC PERMOHONAN HAPUS OLEH DPM
      approveProkerDeletion: (requestId, reviewNote = '') => {
        const todayStr = new Date().toISOString().split('T')[0];
        const req = get().deletionRequests.find(r => r.id === requestId);
        if (!req) return { success: false, message: 'Permohonan tidak ditemukan' };

        const reviewerName = get().currentUser?.name || 'Ketua DPM';

        const newLog = createLogEntry({
          ormawaId: req.ormawaId,
          type: 'proker_deletion_approved',
          title: `Permohonan Hapus Disetujui DPM: ${req.prokerTitle}`,
          description: `DPM (${reviewerName}) menyetujui penghapusan proker "${req.prokerTitle}" dari ${req.ormawaName}. Proker resmi dihapus dari sistem pengawasan.${reviewNote ? ` Catatan: "${reviewNote}"` : ''}`,
          actor: reviewerName,
          prokerTitle: req.prokerTitle,
          prokerId: req.prokerId,
          formattedDate: get().getFormattedDate()
        });

        const ormawaNotif = {
          id: `notif-${Date.now()}`,
          title: `Permohonan Hapus Proker Disetujui (ACC)`,
          message: `DPM telah menyetujui permohonan pembatalan proker "${req.prokerTitle}". Proker telah dihapus dari agenda.${reviewNote ? ` Catatan: "${reviewNote}"` : ''}`,
          time: 'Baru saja',
          date: get().getFormattedDate(),
          type: 'deletion_approved',
          targetOrmawaId: req.ormawaId,
          isRead: false,
          linkTab: 'proker',
          linkId: req.prokerId
        };

        set((state) => ({
          prokers: state.prokers.filter(p => p.id !== req.prokerId),
          deletionRequests: state.deletionRequests.map(r => r.id === requestId ? {
            ...r,
            status: 'approved',
            reviewNote: reviewNote || 'Disetujui oleh DPM FASILKOM',
            reviewedBy: reviewerName,
            reviewedDate: todayStr
          } : r),
          activityLogs: [newLog, ...state.activityLogs],
          notifications: [ormawaNotif, ...state.notifications]
        }));

        return { success: true };
      },

      // TOLAK PERMOHONAN HAPUS OLEH DPM
      rejectProkerDeletion: (requestId, reviewNote = 'Permohonan dibatalkan oleh DPM') => {
        const todayStr = new Date().toISOString().split('T')[0];
        const req = get().deletionRequests.find(r => r.id === requestId);
        if (!req) return { success: false, message: 'Permohonan tidak ditemukan' };

        const reviewerName = get().currentUser?.name || 'Ketua DPM';

        const newLog = createLogEntry({
          ormawaId: req.ormawaId,
          type: 'proker_deletion_rejected',
          title: `Permohonan Hapus Ditolak DPM: ${req.prokerTitle}`,
          description: `DPM menolak permohonan penghapusan proker "${req.prokerTitle}". Alasan penolakan: "${reviewNote}". Proker dikembalikan ke status aktif pengawasan.`,
          actor: reviewerName,
          prokerTitle: req.prokerTitle,
          prokerId: req.prokerId,
          formattedDate: get().getFormattedDate()
        });

        const ormawaNotif = {
          id: `notif-${Date.now()}`,
          title: `Permohonan Hapus Proker Ditolak DPM`,
          message: `DPM tidak menyetujui permohonan pembatalan proker "${req.prokerTitle}". Catatan DPM: "${reviewNote}". Proker tetap harus dilaksanakan / dikoordinasikan kembali.`,
          time: 'Baru saja',
          date: get().getFormattedDate(),
          type: 'deletion_rejected',
          targetOrmawaId: req.ormawaId,
          isRead: false,
          linkTab: 'proker',
          linkId: req.prokerId
        };

        set((state) => ({
          prokers: state.prokers.map(p => {
            if (p.id === req.prokerId) {
              return {
                ...p,
                deletionPending: false,
                status: p.previousStatus || (p.proposal?.fileName ? 'proposal_pending' : 'draft')
              };
            }
            return p;
          }),
          deletionRequests: state.deletionRequests.map(r => r.id === requestId ? {
            ...r,
            status: 'rejected',
            reviewNote,
            reviewedBy: reviewerName,
            reviewedDate: todayStr
          } : r),
          activityLogs: [newLog, ...state.activityLogs],
          notifications: [ormawaNotif, ...state.notifications]
        }));

        return { success: true };
      },

      // 2. UPLOAD PROPOSAL UNTUK PROKER TERTENTU
      uploadProposal: (prokerId, fileInfo) => {
        const todayStr = new Date().toISOString().split('T')[0];
        let syncedProposal = null;
        
        set((state) => {
          const proker = state.prokers.find(p => p.id === prokerId);
          if (!proker) return state;

          const { diffDays, isDadakan } = checkIsDadakan(proker.startDate, todayStr, 5);

          const updatedProposal = {
            fileName: fileInfo.name || 'Proposal_Kegiatan.pdf',
            fileSize: fileInfo.size || '2.4 MB',
            fileUrl: fileInfo.fileUrl || null,
            filePath: fileInfo.filePath || null,
            uploadDate: todayStr,
            isDadakan,
            reviewStatus: 'pending',
            approvedDate: null,
            approvedBy: null,
            notes: proker.proposal?.notes || [],
            revisionItems: proker.proposal?.revisionItems || []
          };
          syncedProposal = updatedProposal;

          const ormawaName = state.ormawas.find(o => o.id === proker.ormawaId)?.name || 'Ormawa';
          const newLog = createLogEntry({
            ormawaId: proker.ormawaId,
            type: 'proposal_uploaded',
            title: `Proposal Diunggah: ${proker.title}`,
            description: `${ormawaName} mengunggah berkas proposal. Selisih ke Hari-H: ${diffDays} hari (${isDadakan ? 'DITANDAI TERLAMBAT < H-5' : 'MEMENUHI BATAS ≥ H-5'}).`,
            actor: (get().currentUser?.name || 'Sistem'),
            formattedDate: get().getFormattedDate()
          });

          return {
            prokers: state.prokers.map(p => p.id === prokerId ? {
              ...p,
              status: 'proposal_pending',
              proposal: updatedProposal
            } : p),
            activityLogs: [newLog, ...state.activityLogs]
          };
        });

        if (isSupabaseConfigured && syncedProposal) {
          prokerService.submitProposal(prokerId, syncedProposal).catch(err => {
            console.warn('[useStore] uploadProposal cloud sync error:', err);
          });
        }
      },

      // 3. REVIEW PROPOSAL (ACC / REVISI DENGAN CATATAN DPM)
      reviewProposal: (prokerId, status, noteText) => {
        const todayStr = new Date().toISOString().split('T')[0];
        const isApproved = status === 'approved';
        
        set((state) => {
          const proker = state.prokers.find(p => p.id === prokerId);
          if (!proker || !proker.proposal) return state;

          const newNote = noteText ? {
            id: Date.now(),
            author: (get().currentUser?.name || 'Sistem'),
            text: noteText,
            date: todayStr
          } : null;

          const existingNotes = proker.proposal.notes || [];
          const updatedNotes = newNote ? [...existingNotes, newNote] : existingNotes;

          const newStatus = isApproved ? 'proposal_approved' : 'proposal_revisi';

          const updatedProposal = {
            ...proker.proposal,
            reviewStatus: isApproved ? 'approved' : 'revisi',
            approvedDate: isApproved ? todayStr : null,
            approvedBy: isApproved ? (get().currentUser?.name || 'Sistem') : null,
            notes: updatedNotes,
            revisionItems: proker.proposal.revisionItems || []
          };

          const newLog = createLogEntry({
            ormawaId: proker.ormawaId,
            type: isApproved ? 'proposal_approved' : 'proposal_revisi',
            title: isApproved ? `Proposal Disetujui (ACC): ${proker.title}` : `Catatan Revisi Proposal: ${proker.title}`,
            description: isApproved 
              ? `Ketua DPM resmi menyetujui proposal ${proker.title}. Proker siap berlanjut ke tahap pelaksanaan.`
              : `DPM memberikan catatan revisi: "${noteText || 'Proposal memerlukan revisi butir teknis sebelum disetujui.'}"`,
            actor: (get().currentUser?.name || 'Sistem'),
            formattedDate: get().getFormattedDate()
          });

          return {
            prokers: state.prokers.map(p => p.id === prokerId ? {
              ...p,
              status: newStatus,
              proposal: updatedProposal
            } : p),
            activityLogs: [newLog, ...state.activityLogs]
          };
        });

        if (isSupabaseConfigured) {
          prokerService.reviewProposal(prokerId, {
            status: isApproved ? 'proposal_approved' : 'proposal_revisi',
            revisionNotes: noteText,
            reviewerProfile: get().currentUser
          }).catch(err => {
            console.warn('[useStore] reviewProposal cloud sync error:', err);
          });
        }
      },

      // ACTION: TAMBAH BUTIR REVISI PROPOSAL
      addProposalRevisionItem: (prokerId, text) => {
        if (!text || !text.trim()) return;
        const todayStr = new Date().toISOString().split('T')[0];
        const newItem = {
          id: `rev-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          text: text.trim(),
          completed: false,
          addedBy: (get().currentUser?.name || 'Sistem'),
          date: todayStr
        };

        set((state) => {
          const proker = state.prokers.find(p => p.id === prokerId);
          if (!proker || !proker.proposal) return state;

          const currentRevisionItems = proker.proposal.revisionItems || [];
          const updatedRevisionItems = [...currentRevisionItems, newItem];

          const updatedProposal = {
            ...proker.proposal,
            revisionItems: updatedRevisionItems,
            reviewStatus: 'revisi'
          };

          const newLog = createLogEntry({
            ormawaId: proker.ormawaId,
            type: 'proposal_revision_item_added',
            title: `Poin Revisi Proposal Ditambahkan: ${proker.title}`,
            description: `${(get().currentUser?.name || 'Sistem')} menambahkan butir revisi: "${newItem.text}".`,
            actor: (get().currentUser?.name || 'Sistem'),
            prokerTitle: proker.title,
            prokerId: proker.id,
            formattedDate: get().getFormattedDate()
          });

          return {
            prokers: state.prokers.map(p => p.id === prokerId ? {
              ...p,
              status: 'proposal_revisi',
              proposal: updatedProposal
            } : p),
            activityLogs: [newLog, ...state.activityLogs]
          };
        });
      },

      // ACTION: TOGGLE SELESAI BUTIR REVISI
      toggleProposalRevisionItem: (prokerId, itemId) => {
        set((state) => {
          const proker = state.prokers.find(p => p.id === prokerId);
          if (!proker || !proker.proposal || !proker.proposal.revisionItems) return state;

          let targetItemText = '';
          let isNowCompleted = false;

          const updatedRevisionItems = proker.proposal.revisionItems.map(item => {
            if (item.id === itemId) {
              targetItemText = item.text;
              isNowCompleted = !item.completed;
              return { ...item, completed: isNowCompleted };
            }
            return item;
          });

          const updatedProposal = {
            ...proker.proposal,
            revisionItems: updatedRevisionItems
          };

          const newLog = createLogEntry({
            ormawaId: proker.ormawaId,
            type: 'proposal_revision_item_toggled',
            title: `Status Poin Revisi Diubah: ${proker.title}`,
            description: `Butir revisi "${targetItemText}" ditandai ${isNowCompleted ? 'SELESAI DIPERBAIKI' : 'BELUM SELESAI'} oleh ${(get().currentUser?.name || 'Sistem')}.`,
            actor: (get().currentUser?.name || 'Sistem'),
            prokerTitle: proker.title,
            prokerId: proker.id,
            formattedDate: get().getFormattedDate()
          });

          return {
            prokers: state.prokers.map(p => p.id === prokerId ? {
              ...p,
              proposal: updatedProposal
            } : p),
            activityLogs: [newLog, ...state.activityLogs]
          };
        });
      },

      // ACTION: HAPUS BUTIR REVISI PROPOSAL
      deleteProposalRevisionItem: (prokerId, itemId) => {
        set((state) => {
          const proker = state.prokers.find(p => p.id === prokerId);
          if (!proker || !proker.proposal || !proker.proposal.revisionItems) return state;

          return {
            prokers: state.prokers.map(p => p.id === prokerId ? {
              ...p,
              proposal: {
                ...p.proposal,
                revisionItems: p.proposal.revisionItems.filter(item => item.id !== itemId)
              }
            } : p)
          };
        });
      },

      // UPDATE DETAIL LENGKAP PROKER
      updateProkerDetails: (prokerId, updatedData) => {
        const existing = get().prokers.find(p => p.id === prokerId);
        const merged = existing ? { ...existing, ...updatedData } : null;

        set((state) => ({
          prokers: state.prokers.map(p => 
            p.id === prokerId ? { ...p, ...updatedData } : p
          )
        }));

        if (isSupabaseConfigured && merged) {
          const payload = {
            ...(updatedData.description !== undefined ? { description: merged.description || '' } : {}),
            ...(updatedData.location !== undefined ? { location: merged.location || '' } : {}),
            ...(updatedData.rab !== undefined ? { rab: Number(merged.rab) || 0 } : {}),
            ...(updatedData.tujuan !== undefined ||
            updatedData.kepanitiaan !== undefined ||
            updatedData.rundown !== undefined ||
            updatedData.rabBreakdown !== undefined ||
            updatedData.funding !== undefined ||
            updatedData.documentation !== undefined
              ? {
                  proposal_data: {
                    ...(merged.proposal || {}),
                    ...(merged.tujuan !== undefined ? { tujuan: merged.tujuan } : {}),
                    ...(merged.kepanitiaan !== undefined ? { kepanitiaan: merged.kepanitiaan } : {}),
                    ...(merged.rundown !== undefined ? { rundown: merged.rundown } : {}),
                    ...(merged.rabBreakdown !== undefined ? { rabBreakdown: merged.rabBreakdown } : {}),
                    ...(merged.funding !== undefined ? { funding: merged.funding } : {}),
                    ...(merged.documentation !== undefined
                      ? {
                          // Hindari menyimpan raw base64 video besar ke kolom JSONB Postgres
                          documentation: (merged.documentation || []).filter(
                            (m) => !(typeof m?.url === 'string' && m.url.startsWith('data:video'))
                          ),
                        }
                      : {})
                  }
                }
              : {})
          };
          if (Object.keys(payload).length > 0) {
            prokerService.updateProker(prokerId, payload)
              .catch(err => console.warn('[useStore] updateProkerDetails cloud sync error:', err));
          }
        }
      },

      // SUBMIT REVISI PROPOSAL OLEH ORMAWA
      submitProposalRevision: (prokerId, fileInfo, changelogNotes = '') => {
        const todayStr = new Date().toISOString().split('T')[0];
        const proker = get().prokers.find(p => p.id === prokerId);
        if (!proker) return { success: false, message: 'Proker tidak ditemukan' };

        const ormawa = get().ormawas.find(o => o.id === proker.ormawaId);
        const ormawaName = ormawa?.name || proker.ormawaId.toUpperCase();
        const currentVersion = proker.proposal?.version || 1;
        const newVersion = currentVersion + 1;

        const newChangelogNote = {
          id: Date.now(),
          author: get().currentUser?.name || ormawaName,
          text: `[Revisi v${newVersion}] ${changelogNotes || 'Pengajuan berkas perbaikan proposal sesuai catatan DPM.'}`,
          date: todayStr,
          isChangelog: true
        };

        const existingNotes = proker.proposal?.notes || [];

        const updatedProposal = {
          ...proker.proposal,
          fileName: fileInfo?.name || `Proposal_Revisi_v${newVersion}_${proker.title.replace(/\s+/g, '_')}.pdf`,
          fileSize: fileInfo?.size || '2.8 MB',
          uploadDate: todayStr,
          reviewStatus: 'pending',
          version: newVersion,
          notes: [...existingNotes, newChangelogNote]
        };

        const newLog = createLogEntry({
          ormawaId: proker.ormawaId,
          type: 'proposal_revision_submitted',
          title: `Berkas Revisi Proposal Diunggah: ${proker.title} (v${newVersion})`,
          description: `${ormawaName} mengunggah berkas revisi proposal ke-${newVersion}. Catatan perbaikan: "${changelogNotes || 'Telah disesuaikan dengan checklist revisi DPM'}". Status dialihkan kembali ke antrean review DPM.`,
          actor: get().currentUser?.name || ormawaName,
          prokerTitle: proker.title,
          prokerId: proker.id,
          formattedDate: get().getFormattedDate()
        });

        const dpmNotif = {
          id: `notif-${Date.now()}`,
          title: `Revisi Proposal Masuk: ${proker.title}`,
          message: `${ormawaName} telah mengunggah revisi proposal (v${newVersion}) untuk ditinjau ulang DPM.`,
          time: 'Baru saja',
          date: get().getFormattedDate(),
          type: 'proposal_revised',
          targetOrmawaId: 'dpm',
          isRead: false,
          linkTab: 'proker',
          linkId: proker.id
        };

        set((state) => ({
          prokers: state.prokers.map(p => p.id === prokerId ? {
            ...p,
            status: 'proposal_pending',
            proposal: updatedProposal
          } : p),
          activityLogs: [newLog, ...state.activityLogs],
          notifications: [dpmNotif, ...state.notifications]
        }));

        return { success: true };
      },

      // SUBMIT REVISI LPJ OLEH ORMAWA
      submitLpjRevision: (prokerId, fileInfo, changelogNotes = '') => {
        const todayStr = new Date().toISOString().split('T')[0];
        const proker = get().prokers.find(p => p.id === prokerId);
        if (!proker) return { success: false, message: 'Proker tidak ditemukan' };

        const ormawa = get().ormawas.find(o => o.id === proker.ormawaId);
        const ormawaName = ormawa?.name || proker.ormawaId.toUpperCase();
        const currentVersion = proker.lpj?.version || 1;
        const newVersion = currentVersion + 1;

        const newChangelogNote = {
          id: Date.now(),
          author: get().currentUser?.name || ormawaName,
          text: `[Revisi LPJ v${newVersion}] ${changelogNotes || 'Perbaikan berkas LPJ dan kelengkapan bukti transaksi.'}`,
          date: todayStr,
          isChangelog: true
        };

        const existingNotes = proker.lpj?.notes || [];

        const updatedLpj = {
          ...proker.lpj,
          fileName: fileInfo?.name || `LPJ_Revisi_v${newVersion}_${proker.title.replace(/\s+/g, '_')}.pdf`,
          fileSize: fileInfo?.size || '5.5 MB',
          uploadDate: todayStr,
          reviewStatus: 'pending',
          version: newVersion,
          notes: [...existingNotes, newChangelogNote]
        };

        const newLog = createLogEntry({
          ormawaId: proker.ormawaId,
          type: 'lpj_revision_submitted',
          title: `Berkas Revisi LPJ Diunggah: ${proker.title}`,
          description: `${ormawaName} mengunggah berkas revisi LPJ. Catatan: "${changelogNotes}". Menunggu audit ulang DPM.`,
          actor: get().currentUser?.name || ormawaName,
          prokerTitle: proker.title,
          prokerId: proker.id,
          formattedDate: get().getFormattedDate()
        });

        const dpmNotif = {
          id: `notif-${Date.now()}`,
          title: `Revisi LPJ Masuk: ${proker.title}`,
          message: `${ormawaName} telah mengunggah revisi LPJ untuk diaudit kembali oleh DPM.`,
          time: 'Baru saja',
          date: get().getFormattedDate(),
          type: 'lpj_revised',
          targetOrmawaId: 'dpm',
          isRead: false,
          linkTab: 'proker',
          linkId: proker.id
        };

        set((state) => ({
          prokers: state.prokers.map(p => p.id === prokerId ? {
            ...p,
            status: 'lpj_pending',
            lpj: updatedLpj
          } : p),
          activityLogs: [newLog, ...state.activityLogs],
          notifications: [dpmNotif, ...state.notifications]
        }));

        return { success: true };
      },

      // 4. INSPEKSI LAPANGAN HARI-H DPM
      saveInspection: (prokerId, inspectionData) => {
        if (!canAuditProker(get().currentUser?.role)) {
          return { success: false, error: 'Akses ditolak: hanya Komisi Pengawasan dan Wakil Ketua Umum yang dapat mengisi inspeksi.' };
        }
        const todayStr = new Date().toISOString().split('T')[0];
        let syncedInspection = null;

        set((state) => {
          const proker = state.prokers.find(p => p.id === prokerId);
          if (!proker) return state;

          const parsedPeserta = inspectionData.realisasiPeserta !== '' && inspectionData.realisasiPeserta !== undefined && inspectionData.realisasiPeserta !== null
            ? Number(inspectionData.realisasiPeserta)
            : proker.targetPeserta;

          const inspectionObj = {
            inspected: true,
            inspectorName: (inspectionData.inspectorName || get().currentUser?.name || 'Sistem').trim(),
            inspectorNim: (inspectionData.inspectorNim || get().currentUser?.nim || '').trim(),
            inspectorRole: (inspectionData.inspectorRole || '').trim(),
            sessionLabel: (inspectionData.sessionLabel || 'Hari 1').trim(),
            mitraLocation: (inspectionData.mitraLocation || '').trim(),
            inspectionDate: todayStr,
            rundownAccuracy: inspectionData.rundownAccuracy || 'On-Time',
            sopCompliance: inspectionData.sopCompliance || 'Sangat Patuh',
            realisasiPeserta: Number.isFinite(parsedPeserta) && parsedPeserta >= 0 ? parsedPeserta : proker.targetPeserta,
            highlights: (inspectionData.highlights || '').trim(),
            obstacles: Array.isArray(inspectionData.obstacles) ? inspectionData.obstacles : [],
            budgetOrScheduleChanges: (inspectionData.budgetOrScheduleChanges || '').trim(),
            evidencePhotoUrl: (inspectionData.evidencePhotoUrl || '').trim(),
            evidenceVideoUrl: (inspectionData.evidenceVideoUrl || '').trim(),
            inspectionNotes: (inspectionData.inspectionNotes || '').trim() || 'Pengawasan hari-H terlaksana dengan baik.'
          };
          syncedInspection = inspectionObj;

          const newLog = createLogEntry({
            ormawaId: proker.ormawaId,
            type: 'inspection_done',
            title: `Berita Acara Hari-H Diisi: ${proker.title}`,
            description: `Tim Pengawasan telah melakukan pengawasan lapangan. Rundown: ${inspectionObj.rundownAccuracy}. Kepatuhan SOP: ${inspectionObj.sopCompliance}.`,
            actor: (get().currentUser?.name || 'Sistem'),
            formattedDate: get().getFormattedDate()
          });

          return {
            prokers: state.prokers.map(p => p.id === prokerId ? {
              ...p,
              realisasiPeserta: inspectionObj.realisasiPeserta,
              inspection: inspectionObj
            } : p),
            activityLogs: [newLog, ...state.activityLogs]
          };
        });

        if (isSupabaseConfigured && syncedInspection) {
          prokerService.submitInspection(prokerId, syncedInspection).catch(err => {
            console.warn('[useStore] saveInspection cloud sync error:', err);
          });
        }
        return { success: true };
      },

      // 5. UPLOAD LPJ PROKER
      uploadLPJ: (prokerId, fileInfo) => {
        const todayStr = new Date().toISOString().split('T')[0];
        let syncedLPJ = null;

        set((state) => {
          const proker = state.prokers.find(p => p.id === prokerId);
          if (!proker) return state;

          const deadlineObj = new Date(proker.lpj?.deadlineDate || proker.endDate);
          const uploadDateObj = new Date(todayStr);
          const isOverdue = uploadDateObj.getTime() > deadlineObj.getTime();

          const updatedLPJ = {
            fileName: fileInfo.name || 'LPJ_Kegiatan_Final.pdf',
            fileSize: fileInfo.size || '5.2 MB',
            fileUrl: fileInfo.fileUrl || null,
            filePath: fileInfo.filePath || null,
            uploadDate: todayStr,
            deadlineDate: proker.lpj?.deadlineDate,
            isOverdue,
            reviewStatus: 'pending',
            notes: proker.lpj?.notes || [],
            auditScore: null,
            auditDetails: null
          };
          syncedLPJ = updatedLPJ;

          const ormawaName = state.ormawas.find(o => o.id === proker.ormawaId)?.name || 'Ormawa';
          const newLog = createLogEntry({
            ormawaId: proker.ormawaId,
            type: 'lpj_uploaded',
            title: `Berkas LPJ Diunggah: ${proker.title}`,
            description: `${ormawaName} mengunggah berkas LPJ dan nota keuangan. Status waktu: ${isOverdue ? 'MELAMPAUI BATAS WAKTU (> 1 BULAN)' : 'MEMENUHI BATAS WAKTU (≤ 1 BULAN)'}.`,
            actor: (get().currentUser?.name || 'Sistem'),
            formattedDate: get().getFormattedDate()
          });

          return {
            prokers: state.prokers.map(p => p.id === prokerId ? {
              ...p,
              status: isOverdue ? 'lpj_overdue' : 'lpj_pending',
              lpj: updatedLPJ
            } : p),
            activityLogs: [newLog, ...state.activityLogs]
          };
        });

        if (isSupabaseConfigured && syncedLPJ) {
          prokerService.submitLpj(prokerId, syncedLPJ).catch(err => {
            console.warn('[useStore] uploadLPJ cloud sync error:', err);
          });
        }
      },

      // 5.b. UPLOAD DOKUMEN LAINNYA
      uploadOtherDoc: (prokerId, fileInfo, docTitle = 'Dokumen Lainnya') => {
        const todayStr = new Date().toISOString().split('T')[0];
        let syncedDocs = null;

        set((state) => {
          const proker = state.prokers.find(p => p.id === prokerId);
          if (!proker) return state;

          const newDoc = {
            id: `doc-${Date.now()}`,
            fileName: fileInfo.name || 'Dokumen_Pendukung.pdf',
            fileSize: fileInfo.size || '1.8 MB',
            fileUrl: fileInfo.fileUrl || null,
            filePath: fileInfo.filePath || null,
            uploadDate: todayStr,
            title: docTitle || fileInfo.name || 'Dokumen Lampiran / SK',
            reviewStatus: 'verified',
            notes: []
          };

          const existingDocs = proker.otherDocs || [];
          syncedDocs = [...existingDocs, newDoc];
          const ormawaName = state.ormawas.find(o => o.id === proker.ormawaId)?.name || 'Ormawa';
          const newLog = createLogEntry({
            ormawaId: proker.ormawaId,
            type: 'doc_uploaded',
            title: `Dokumen Lainnya Diunggah: ${newDoc.fileName}`,
            description: `${ormawaName} mengunggah dokumen administrasi/lampiran untuk kegiatan ${proker.title}.`,
            actor: (get().currentUser?.name || 'Sistem'),
            formattedDate: get().getFormattedDate()
          });

          return {
            prokers: state.prokers.map(p => p.id === prokerId ? {
              ...p,
              otherDocs: syncedDocs
            } : p),
            activityLogs: [newLog, ...state.activityLogs]
          };
        });

        if (isSupabaseConfigured && syncedDocs) {
          prokerService.updateProker(prokerId, { other_docs: syncedDocs }).catch(err => {
            console.warn('[useStore] uploadOtherDoc cloud sync error:', err);
          });
        }
      },

      // 6. AUDIT PARAMETER KEBERHASILAN PROKER DPM (5 Pilar x 20% = 100%)
      auditLPJ: (prokerId, auditData) => {
        if (!canAuditProker(get().currentUser?.role)) {
          return { success: false, error: 'Akses ditolak: hanya Komisi Pengawasan dan Wakil Ketua Umum yang dapat mengisi penilaian.' };
        }
        const todayStr = new Date().toISOString().split('T')[0];
        const summary = calculateAuditSummary(auditData);

        const auditDetails = {
          scale: summary.scale,
          rundownScore: summary.rundownScore,
          pesertaScore: summary.pesertaScore,
          anggaranScore: summary.anggaranScore,
          slaScore: summary.slaScore,
          outputScore: summary.outputScore,
          rawTotal: summary.rawTotal,
          totalScore: summary.totalScore,
          predikat: summary.predikat,
          questionAnswers: auditData.questionAnswers && typeof auditData.questionAnswers === 'object' ? auditData.questionAnswers : undefined,
          catatanDPM: (auditData.catatanDPM || '').trim() || 'Pelaksanaan kegiatan telah diaudit dan disahkan oleh Komisi Pengawasan DPM Fasilkom UMB.',
          auditedBy: (get().currentUser?.name || 'Sistem'),
          auditDate: todayStr
        };

        let syncedRealisasiDana = 0;
        let syncedRealisasiPeserta = 0;

        set((state) => {
          const proker = state.prokers.find(p => p.id === prokerId);
          if (!proker) return state;

          const parsedDana = auditData.realisasiDana !== undefined && auditData.realisasiDana !== null && auditData.realisasiDana !== ''
            ? Number(auditData.realisasiDana)
            : (Number(proker.realisasiDana) || Number(proker.rab) || 0);
          syncedRealisasiDana = Number.isFinite(parsedDana) && parsedDana >= 0 ? parsedDana : 0;

          const parsedPeserta = auditData.realisasiPeserta !== undefined && auditData.realisasiPeserta !== null && auditData.realisasiPeserta !== ''
            ? Number(auditData.realisasiPeserta)
            : (Number(proker.realisasiPeserta) || Number(proker.targetPeserta) || 0);
          syncedRealisasiPeserta = Number.isFinite(parsedPeserta) && parsedPeserta >= 0 ? parsedPeserta : 0;

          const updatedLPJ = {
            ...proker.lpj,
            reviewStatus: 'approved',
            auditScore: summary.totalScore,
            realisasiDana: syncedRealisasiDana,
            realisasiPeserta: syncedRealisasiPeserta,
            auditDetails
          };

          const newLog = createLogEntry({
            ormawaId: proker.ormawaId,
            type: 'lpj_approved',
            title: `Audit Selesai: ${proker.title} - Skor ${summary.totalScore}% (${summary.predikat})`,
            description: `Komisi Pengawasan mengesahkan penilaian ${proker.title} dengan predikat ${summary.predikat} (Skor Akhir: ${summary.totalScore}%). Catatan: "${auditDetails.catatanDPM}"`,
            actor: (get().currentUser?.name || 'Sistem'),
            formattedDate: get().getFormattedDate()
          });

          return {
            prokers: state.prokers.map(p => p.id === prokerId ? {
              ...p,
              status: 'completed',
              realisasiDana: syncedRealisasiDana,
              realisasiPeserta: syncedRealisasiPeserta,
              lpj: updatedLPJ
            } : p),
            activityLogs: [newLog, ...state.activityLogs]
          };
        });

        if (isSupabaseConfigured) {
          prokerService.auditLpj(prokerId, {
            totalScore: summary.totalScore,
            auditDetails,
            realisasiDana: syncedRealisasiDana,
            realisasiPeserta: syncedRealisasiPeserta
          }).catch(err => {
            console.warn('[useStore] auditLPJ cloud sync error:', err);
          });
        }
        return { success: true, summary };
      },

      // 7. TERBITKAN SURAT PERINGATAN (SP 1, SP 2, SP 3)
      issueSP: (spPayload) => {
        const todayStr = new Date().toISOString().split('T')[0];
        const romanMonths = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
        const currentMonth = romanMonths[new Date().getMonth()];
        const currentYear = new Date().getFullYear();
        const count = get().suratPeringatan.length + 1;
        const noSurat = `0${count}/SP-${spPayload.level}/DPM-FASILKOM/UMB/${currentMonth}/${currentYear}`;

        const currentUser = get().currentUser;
        const isWakil = currentUser?.role === 'wakil';
        const signerName = currentUser?.name || (isWakil ? 'Wakil Ketua DPM' : 'Muhammad Daffa Aulia Syahrul');
        const signerRole = isWakil 
          ? 'Wakil Ketua DPM FASILKOM Universitas Mercu Buana' 
          : 'Ketua DPM FASILKOM Universitas Mercu Buana';
        const roleLabel = isWakil ? 'Wakil Ketua DPM' : 'Ketua DPM';

        const spItem = {
          id: `sp-${Date.now()}`,
          noSurat,
          ormawaId: spPayload.ormawaId,
          ormawaName: get().ormawas.find(o => o.id === spPayload.ormawaId)?.name || 'Ormawa',
          level: spPayload.level,
          title: `Surat Peringatan ${spPayload.level} (SP ${spPayload.level}) - ${spPayload.prokerTitle}`,
          reason: spPayload.reason,
          prokerId: spPayload.prokerId,
          prokerTitle: spPayload.prokerTitle,
          date: todayStr,
          signer: signerName,
          signerRole: signerRole,
          status: 'active', // 'active' | 'clarification_submitted' | 'resolved'
          clarification: null,
          resolveNote: null,
          clarificationRejectNote: null,
          resolvedDate: null
        };

        const newLog = createLogEntry({
          ormawaId: spPayload.ormawaId,
          type: 'sp_issued',
          title: `Penerbitan ${spItem.title}`,
          description: `${roleLabel} menerbitkan ${spItem.title} dengan No: ${noSurat}. Alasan: ${spPayload.reason}`,
          actor: (currentUser?.name || roleLabel),
          formattedDate: get().getFormattedDate()
        });

        const spNotif = {
          id: `notif-${Date.now()}`,
          title: `Surat Peringatan ${spPayload.level} Diterbitkan!`,
          message: `DPM menerbitkan SP ${spPayload.level} untuk kegiatan "${spPayload.prokerTitle}". Segera berikan tanggapan / klarifikasi.`,
          time: 'Baru saja',
          date: get().getFormattedDate(),
          type: 'sp_issued',
          targetOrmawaId: spPayload.ormawaId,
          isRead: false,
          linkTab: 'sp',
          linkId: spItem.id
        };

        set((state) => ({
          suratPeringatan: [spItem, ...state.suratPeringatan],
          activityLogs: [newLog, ...state.activityLogs],
          notifications: [spNotif, ...state.notifications]
        }));

        return spItem;
      },

      // 8. RESOLVE SP LANGSUNG OLEH DPM
      resolveSP: (spId, noteText = 'SP ditandai terselesaikan oleh DPM') => {
        const todayStr = new Date().toISOString().split('T')[0];
        set((state) => ({
          suratPeringatan: state.suratPeringatan.map(s => s.id === spId ? { 
            ...s, 
            status: 'resolved',
            resolveNote: noteText,
            resolvedDate: todayStr
          } : s)
        }));
      },

      // 9. BANK TEMPLATE DOKUMEN
      addTemplate: (newTemplate) => {
        const id = `tpl-${Date.now()}`;
        const templateItem = {
          id,
          title: newTemplate.title,
          category: newTemplate.category,
          categorySlug: newTemplate.categorySlug || 'dispensasi',
          format: newTemplate.format || 'DOCX',
          fileSize: newTemplate.fileSize || '150 KB',
          downloadCount: 0,
          updatedAt: new Date().toISOString().split('T')[0],
          isOfficial: false,
          isCustom: true,
          periode: newTemplate.periode || '2026/2027',
          author: newTemplate.author || (get().currentUser?.name || 'Sistem'),
          description: newTemplate.description || '',
          tags: newTemplate.tags || ['Custom', 'Template Baru'],
          fields: newTemplate.fields || ['[Nama Ormawa]', '[Tanggal]', '[Nama Proker]'],
          contentPreview: newTemplate.contentPreview || 'Template Dokumen Resmi'
        };

        set((state) => ({
          templates: [templateItem, ...state.templates],
          activityLogs: [
            createLogEntry({
              ormawaId: 'dpm',
              type: 'template_added',
              title: `Template Ditambahkan: ${templateItem.title}`,
              description: `Template baru "${templateItem.title}" berhasil ditambahkan ke Bank Template Dokumen.`,
              actor: (get().currentUser?.name || 'Sistem'),
              formattedDate: get().getFormattedDate()
            }),
            ...state.activityLogs
          ]
        }));

        return templateItem;
      },

      deleteTemplate: (templateId) => {
        set((state) => {
          const target = state.templates.find(t => t.id === templateId);
          return {
            templates: state.templates.filter(t => t.id !== templateId),
            activityLogs: target ? [
              createLogEntry({
                ormawaId: 'dpm',
                type: 'template_deleted',
                title: `Template Dihapus: ${target.title}`,
                description: `Template dokumen "${target.title}" telah dihapus dari sistem oleh ${(get().currentUser?.name || 'Sistem')}.`,
                actor: (get().currentUser?.name || 'Sistem'),
                formattedDate: get().getFormattedDate()
              }),
              ...state.activityLogs
            ] : state.activityLogs
          };
        });
      },

      updateTemplate: (templateId, updatedData) => {
        set((state) => {
          const updatedTemplates = state.templates.map(t => 
            t.id === templateId 
              ? { 
                  ...t, 
                  ...updatedData, 
                  updatedAt: new Date().toISOString().split('T')[0] 
                } 
              : t
          );
          const target = updatedTemplates.find(t => t.id === templateId);
          return {
            templates: updatedTemplates,
            activityLogs: [
              createLogEntry({
                ormawaId: 'dpm',
                type: 'template_updated',
                title: `Template Diperbarui: ${target?.title || 'Dokumen'}`,
                description: `Template "${target?.title || 'Dokumen'}" berhasil diperbarui oleh ${(get().currentUser?.name || 'Sistem')}.`,
                actor: (get().currentUser?.name || 'Sistem'),
                formattedDate: get().getFormattedDate()
              }),
              ...state.activityLogs
            ]
          };
        });
      },

      incrementTemplateDownload: (templateId) => {
        set((state) => ({
          templates: state.templates.map(t => 
            t.id === templateId ? { ...t, downloadCount: (t.downloadCount || 0) + 1 } : t
          )
        }));
      },

      // 11. TAMBAH TRANSAKSI ANGGARAN
      addBudgetTransaction: (newTx) => {
        const id = newTx.id || crypto.randomUUID();
        const todayStr = new Date().toISOString().split('T')[0];
        const nominal = Number(newTx.nominal) || 0;

        const txItem = {
          id,
          ormawaId: newTx.ormawaId,
          prokerId: newTx.prokerId || null,
          type: newTx.type || 'termin1',
          txMode: newTx.txMode || (['termin1', 'termin2', 'operasional', 'konsumsi_logistik', 'lainnya'].includes(newTx.type) ? 'pengeluaran' : 'pemasukan'),
          category: newTx.category || 'Dana Kemahasiswaan Fakultas',
          title: newTx.title || (newTx.txMode === 'pemasukan' ? 'Pemasukan Kas' : 'Pencairan Anggaran'),
          nominal,
          date: newTx.date || todayStr,
          pic: newTx.pic || (get().currentUser?.name || 'Sistem'),
          receiptNumber: newTx.receiptNumber || `KW-${Date.now().toString().slice(-6)}`,
          receiptPhoto: newTx.receiptPhoto || null,
          receiptPhotoName: newTx.receiptPhotoName || null,
          notes: newTx.notes || '',
          status: 'completed'
        };

        set((state) => {
          const updatedTransactions = [txItem, ...(state.budgetTransactions || [])];
          
          const isExpense = txItem.txMode === 'pengeluaran' || ['termin1', 'termin2', 'operasional', 'konsumsi_logistik', 'lainnya'].includes(txItem.type);

          const updatedOrmawas = state.ormawas.map(o => {
            if (o.id === newTx.ormawaId) {
              const additionalSerapan = isExpense ? nominal : 0;
              return {
                ...o,
                serapanAnggaran: (o.serapanAnggaran || 0) + additionalSerapan
              };
            }
            return o;
          });

          let updatedProkers = state.prokers;
          if (newTx.prokerId && isExpense) {
            updatedProkers = state.prokers.map(p => {
              if (p.id === newTx.prokerId) {
                return {
                  ...p,
                  realisasiDana: (p.realisasiDana || 0) + nominal
                };
              }
              return p;
            });
          }

          const ormawa = updatedOrmawas.find(o => o.id === newTx.ormawaId);

          return {
            budgetTransactions: updatedTransactions,
            ormawas: updatedOrmawas,
            prokers: updatedProkers,
            activityLogs: [
              createLogEntry({
                ormawaId: newTx.ormawaId,
                type: 'transaction_added',
                title: `${txItem.txMode === 'pemasukan' ? 'Pemasukan Kas' : 'Pengeluaran Kas'} ${ormawa?.shortName || ''} Dicatat`,
                description: `${txItem.title}: Rp ${nominal.toLocaleString('id-ID')} (${txItem.category})`,
                actor: (get().currentUser?.name || 'Sistem'),
                formattedDate: get().getFormattedDate()
              }),
              ...state.activityLogs
            ]
          };
        });

        if (isSupabaseConfigured) {
          budgetService.addTransaction(txItem, get().currentUser?.username)
            .then(res => {
              if (res && !res.success) {
                console.warn('[useStore] addBudgetTransaction cloud sync warning:', res.message);
              }
            })
            .catch(err => {
              console.warn('[useStore] addBudgetTransaction cloud sync error:', err);
            });
        }

        return txItem;
      },

      deleteBudgetTransaction: (transactionId) => {
        set((state) => {
          const tx = (state.budgetTransactions || []).find(t => t.id === transactionId);
          if (!tx) return state;

          const updatedTransactions = (state.budgetTransactions || []).filter(t => t.id !== transactionId);

          const isExpense = tx.txMode === 'pengeluaran' || ['termin1', 'termin2', 'operasional', 'konsumsi_logistik', 'lainnya'].includes(tx.type);
          const updatedOrmawas = state.ormawas.map(o => {
            if (o.id === tx.ormawaId && isExpense) {
              return {
                ...o,
                serapanAnggaran: Math.max(0, (o.serapanAnggaran || 0) - (tx.nominal || 0))
              };
            }
            return o;
          });

          let updatedProkers = state.prokers;
          if (tx.prokerId) {
            updatedProkers = state.prokers.map(p => {
              if (p.id === tx.prokerId) {
                return {
                  ...p,
                  realisasiDana: Math.max(0, (p.realisasiDana || 0) - (tx.nominal || 0))
                };
              }
              return p;
            });
          }

          return {
            budgetTransactions: updatedTransactions,
            ormawas: updatedOrmawas,
            prokers: updatedProkers
          };
        });

        if (isSupabaseConfigured) {
          budgetService.deleteTransaction(transactionId).catch(err => {
            console.warn('[useStore] deleteBudgetTransaction cloud sync error:', err);
          });
        }
      },

      // 12. NOTIFIKASI INTERAKTIF ROLE-AWARE
      addNotification: (notif) => {
        set((state) => ({
          notifications: [{
            id: `notif-${Date.now()}`,
            time: 'Baru saja',
            date: get().getFormattedDate(),
            isRead: false,
            ...notif
          }, ...state.notifications]
        }));
      },

      markNotificationAsRead: (notifId) => {
        set((state) => ({
          notifications: state.notifications.map(n => n.id === notifId ? { ...n, isRead: true } : n)
        }));
      },

      markAllNotificationsAsRead: (targetOrmawaId) => {
        set((state) => ({
          notifications: state.notifications.map(n => {
            if (!targetOrmawaId || n.targetOrmawaId === targetOrmawaId || (targetOrmawaId !== 'dpm' && n.targetOrmawaId === 'all') || targetOrmawaId === 'dpm') {
              return { ...n, isRead: true };
            }
            return n;
          })
        }));
      },

      // Tracking read status for Histori Proker notification badge
      lastReadHistoryCount: 0,
      markHistoryAsRead: () => {
        const count = get().activityLogs.filter(l => l.type && (l.type.startsWith('proker_') || l.type.startsWith('proposal_') || l.type.startsWith('lpj_'))).length;
        set({ lastReadHistoryCount: count });
      },

      // Tracking seen status for Template Dokumen notification badge
      hasSeenTemplateTab: false,
      markTemplateTabAsSeen: () => {
        set({ hasSeenTemplateTab: true });
      },

      // Reset data
      resetToDefaultData: () => {
        set({
          ormawas: INITIAL_ORMAWA,
          prokers: INITIAL_PROKER,
          suratPeringatan: INITIAL_SP,
          activityLogs: INITIAL_ACTIVITY_LOGS,
          templates: INITIAL_TEMPLATES,
          budgetTransactions: INITIAL_BUDGET_TRANSACTIONS,
          deletionRequests: [],
          notifications: [],
          users: INITIAL_USERS,
          lastReadHistoryCount: 0,
          hasSeenTemplateTab: false
        });
      }
    }),
    {
      name: 'auditmawa-dpm-fasilkom-storage-v3',
      storage: createJSONStorage(() => ({
        getItem: (key) => {
          if (typeof window === 'undefined') return null;
          return localStorage.getItem(key);
        },
        setItem: (key, val) => {
          if (typeof window !== 'undefined') localStorage.setItem(key, val);
        },
        removeItem: (key) => {
          if (typeof window !== 'undefined') localStorage.removeItem(key);
        }
      })),
      partialize: (state) => ({
        ormawas: state.ormawas,
        prokers: state.prokers,
        suratPeringatan: state.suratPeringatan,
        activityLogs: state.activityLogs,
        templates: state.templates,
        budgetTransactions: state.budgetTransactions,
        deletionRequests: state.deletionRequests,
        notifications: state.notifications,
        users: IS_PUBLIC_APP ? [] : state.users,
        lastReadHistoryCount: state.lastReadHistoryCount,
        hasSeenTemplateTab: state.hasSeenTemplateTab
      }),
      merge: (persistedState, currentState) => ({
        ...currentState,
        ...persistedState,
        currentUser: null,
        users: IS_PUBLIC_APP ? [] : (() => {
          const persistedUsers = (persistedState && Array.isArray(persistedState.users) && persistedState.users.length > 0)
            ? persistedState.users
            : currentState.users;

          const userMap = new Map();
          // Masukkan default users terlebih dahulu
          (currentState.users || []).forEach(u => userMap.set(u.id, u));
          // Gabungkan akun-akun yang terdaftar di localStorage
          persistedUsers.forEach(u => {
            const existing = userMap.get(u.id);
            userMap.set(u.id, existing ? { ...existing, ...u } : u);
          });
          return Array.from(userMap.values());
        })(),
        ormawas: currentState.ormawas.map((currentO) => {
          const persistedO = (persistedState?.ormawas || []).find((p) => p.id === currentO.id);
          const persistedPagu = Number(persistedO?.paguAnggaran);
          return {
            ...currentO,
            ...(persistedO || {}),
            // Pakai pagu resmi terbaru bila penyimpanan lokal lama masih 0
            paguAnggaran: persistedPagu > 0 ? persistedPagu : currentO.paguAnggaran,
            ketua: currentO.ketua,
            color: currentO.color,
            pdhColorName: currentO.pdhColorName
          };
        }),
        deletionRequests: (persistedState && Array.isArray(persistedState.deletionRequests))
          ? persistedState.deletionRequests
          : currentState.deletionRequests,
        notifications: (persistedState && Array.isArray(persistedState.notifications))
          ? persistedState.notifications
          : currentState.notifications,
        templates: (persistedState && Array.isArray(persistedState.templates) && persistedState.templates.length > 0)
          ? persistedState.templates.map((t) => {
              const defaultTpl = currentState.templates?.find((init) => init.id === t.id && init.isOfficial);
              return defaultTpl ? { ...t, title: defaultTpl.title, description: defaultTpl.description } : t;
            })
          : currentState.templates,
        budgetTransactions: (persistedState && Array.isArray(persistedState.budgetTransactions))
          ? persistedState.budgetTransactions
          : currentState.budgetTransactions
      })
    }
  )
);

export default useStore;
