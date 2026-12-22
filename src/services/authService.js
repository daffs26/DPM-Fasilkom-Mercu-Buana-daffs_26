import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';

const DOMAIN_SUFFIX = '@gmail.com';
const LOGIN_PROFILE_COLUMNS = 'id, name, username, nim, role, ormawa_id, status, rejection_reason, email, last_login';

const rpcAvailability = {
  rateLimit: true,
  resolve: true,
  session: true,
};

const isMissingRpcError = (error) => {
  if (!error) return false;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return (
    code === 'PGRST202' ||
    code === '42883' ||
    (msg.includes('could not find the function') || (msg.includes('function') && msg.includes('does not exist')))
  );
};

const checkServerRateLimit = async (action, identifier) => {
  if (!rpcAvailability.rateLimit) {
    return { allowed: true };
  }
  try {
    const { data: rlData, error: rlErr } = await supabase.rpc('check_auth_rate_limit', {
      p_action: action,
      p_identifier: identifier,
    });
    if (rlErr) {
      if (isMissingRpcError(rlErr)) {
        rpcAvailability.rateLimit = false;
      }
      return { allowed: true };
    }
    if (rlData && rlData.allowed === false) {
      const waitSec = Number(rlData.retry_after_seconds) || 60;
      const waitLabel = waitSec >= 60 ? `${Math.ceil(waitSec / 60)} menit` : `${waitSec} detik`;
      return {
        allowed: false,
        message: `Terlalu banyak percobaan login dari akun ini. Silakan coba lagi dalam ${waitLabel}.`,
      };
    }
    return { allowed: true };
  } catch {
    return { allowed: true };
  }
};

const resolveNonEmailIdentifier = async (cleanInput) => {
  const cleanNoAt = cleanInput.replace(/^@/, '').toLowerCase();
  const fallbackEmail = getVirtualEmail(cleanInput);

  if (rpcAvailability.resolve) {
    try {
      const { data: rpcRes, error: rpcErr } = await supabase.rpc('resolve_login_identifier', {
        p_identifier: cleanInput,
      });
      if (!rpcErr && rpcRes?.found && rpcRes?.email) {
        return rpcRes.email;
      }
      if (isMissingRpcError(rpcErr)) {
        rpcAvailability.resolve = false;
      } else if (!rpcErr && rpcRes && rpcRes.found === false) {
        return fallbackEmail;
      }
    } catch (e) {
      console.warn('[authService] Resolusi identifier error, fallback ke query profil:', e);
    }
  }

  try {
    const { data: profileMatch } = await supabase
      .from('profiles')
      .select('email, username')
      .or(`email.ilike.${cleanInput.toLowerCase()},username.ilike.${cleanNoAt},nim.ilike.${cleanNoAt}`)
      .maybeSingle();

    if (profileMatch?.email) {
      return profileMatch.email;
    }
    if (profileMatch?.username) {
      return getVirtualEmail(profileMatch.username);
    }
  } catch (e) {
    console.warn('[authService] Fallback query profil error:', e);
  }

  return fallbackEmail;
};

const trackUserSessionInBackground = (accessToken) => {
  if (!rpcAvailability.session) return;
  const deviceInfo = typeof window !== 'undefined' ? window.navigator.userAgent : 'Unknown Device';
  const sessionToken = accessToken ? accessToken.slice(-16) : 'token';

  supabase
    .rpc('register_user_session', {
      p_device_info: deviceInfo,
      p_session_token: sessionToken,
    })
    .then(({ error }) => {
      if (isMissingRpcError(error)) {
        rpcAvailability.session = false;
      }
    })
    .catch((sessionErr) => {
      console.warn('[authService] Sesi multi-device tracking error:', sessionErr);
    });
};

const getVirtualEmail = (username) => {
  const clean = (username || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_.]/g, '')
    .replace(/^\.+|\.+$/g, '')
    .replace(/\.{2,}/g, '.');
  return `${clean || 'user'}.auditmawa${DOMAIN_SUFFIX}`;
};

export const authService = {
  /**
   * Cek ketersediaan alamat Gmail (1 Mahasiswa/Gmail hanya 1 akun)
   */
  async checkGmailAvailability(email) {
    if (!isSupabaseConfigured || !email || !email.includes('@')) {
      return { available: true };
    }
    const clean = email.toLowerCase().trim();
    try {
      const { data: rpcData, error: rpcErr } = await supabase.rpc('check_registration_status', { p_identifier: clean });
      if (!rpcErr && rpcData) {
        return { available: !rpcData.found };
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('id')
        .eq('email', clean)
        .maybeSingle();

      if (error) return { available: true };
      return { available: !data };
    } catch {
      return { available: true };
    }
  },

  /**
   * Cek ketersediaan username (Instagram-style check)
   */
  async checkUsernameAvailability(username) {
    if (!isSupabaseConfigured || !username || username.trim().length < 3) {
      return { available: true };
    }
    const clean = username.toLowerCase().trim();
    try {
      // 1. Coba RPC check_registration_status (bypass RLS agar cek akun pending akurat)
      const { data: rpcData, error: rpcErr } = await supabase.rpc('check_registration_status', { p_identifier: clean });
      if (!rpcErr && rpcData) {
        return { available: !rpcData.found };
      }

      // 2. Fallback query langsung profiles
      const { data, error } = await supabase
        .from('profiles')
        .select('username')
        .eq('username', clean)
        .maybeSingle();

      if (error) return { available: true };
      return { available: !data };
    } catch {
      return { available: true };
    }
  },

  /**
   * Cek ketersediaan NIM (1 Mahasiswa/NIM hanya 1 akun)
   */
  async checkNimAvailability(nim) {
    if (!isSupabaseConfigured || !nim || nim.trim().length < 5) {
      return { available: true };
    }
    const clean = nim.trim();
    try {
      // 1. Coba RPC check_registration_status (bypass RLS agar cek akun pending akurat)
      const { data: rpcData, error: rpcErr } = await supabase.rpc('check_registration_status', { p_identifier: clean });
      if (!rpcErr && rpcData) {
        return { available: !rpcData.found };
      }

      // 2. Fallback query langsung profiles
      const { data, error } = await supabase
        .from('profiles')
        .select('nim')
        .eq('nim', clean)
        .maybeSingle();

      if (error) return { available: true };
      return { available: !data };
    } catch {
      return { available: true };
    }
  },

  /**
   * Login menggunakan Username / NIM dan Password
   */
  async login(identifier, password) {
    if (!isSupabaseConfigured) {
      return { success: false, fallback: true, message: 'Supabase belum terkonfigurasi' };
    }

    const cleanInput = (identifier || '').trim();
    const isDirectEmail = cleanInput.includes('@');
    const cleanKey = cleanInput.toLowerCase();
    let email = isDirectEmail ? cleanKey : getVirtualEmail(cleanInput);
    let authData = null;
    let authError = null;

    if (isDirectEmail) {
      // Fast-path Gmail/email: jalankan rate-limit & signInWithPassword secara paralel (pangkas 2-3 RTT)
      const [rlCheck, signInRes] = await Promise.all([
        checkServerRateLimit('login', cleanKey),
        supabase.auth.signInWithPassword({ email, password }),
      ]);

      if (!rlCheck.allowed) {
        if (signInRes.data?.session) {
          supabase.auth.signOut().catch(() => {});
        }
        return {
          success: false,
          rateLimited: true,
          message: rlCheck.message,
        };
      }

      authData = signInRes.data;
      authError = signInRes.error;
    } else {
      // NIM/username: jalankan rate-limit & resolusi identifier secara paralel
      const [rlCheck, resolvedEmail] = await Promise.all([
        checkServerRateLimit('login', cleanKey),
        resolveNonEmailIdentifier(cleanInput),
      ]);

      if (!rlCheck.allowed) {
        return {
          success: false,
          rateLimited: true,
          message: rlCheck.message,
        };
      }

      email = resolvedEmail;
      const signInRes = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      authData = signInRes.data;
      authError = signInRes.error;

      // Fallback jika akun terdaftar dengan domain legacy @auditmawa.com
      if (authError && email.includes('.auditmawa@gmail.com')) {
        const legacyEmail = `${cleanInput.replace(/^@/, '').toLowerCase()}@auditmawa.com`;
        const legacyRes = await supabase.auth.signInWithPassword({
          email: legacyEmail,
          password,
        });
        if (!legacyRes.error && legacyRes.data?.user) {
          authData = legacyRes.data;
          authError = null;
        }
      }
    }

    if (authError) {
      if (authError.message.includes('Invalid login credentials')) {
        return { success: false, message: 'Alamat Gmail/NIM atau kata sandi tidak sesuai.' };
      }
      if (authError.message.includes('Email not confirmed')) {
        return { success: false, message: 'Konfirmasi email belum dimatikan di Supabase Dashboard (Authentication -> Providers -> Email -> matikan Confirm Email).' };
      }
      return { success: false, message: 'Gagal login. Periksa alamat Gmail/NIM dan kata sandi Anda.' };
    }

    const user = authData.user;

    // Ambil hanya kolom profil yang diperlukan agar payload lebih ringkas
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select(LOGIN_PROFILE_COLUMNS)
      .eq('id', user.id)
      .single();

    if (profileError || !profile) {
      await supabase.auth.signOut();
      return { success: false, message: 'Gagal memuat profil akun. Hubungi administrator DPM.' };
    }

    // Validasi status approval akun
    if (profile.status === 'pending') {
      await supabase.auth.signOut();
      return {
        success: false,
        status: 'pending',
        message: 'Akun Anda masih dalam antrean verifikasi dan persetujuan pimpinan DPM. Silakan hubungi Sekretariat DPM untuk aktivasi.',
      };
    }

    if (profile.status === 'rejected') {
      await supabase.auth.signOut();
      return {
        success: false,
        status: 'rejected',
        reason: profile.rejection_reason,
        message: `Pengajuan akun Anda ditolak oleh Pimpinan DPM.${profile.rejection_reason ? ` Alasan: ${profile.rejection_reason}` : ''}`,
      };
    }

    // Registrasi sesi perangkat di latar belakang agar tidak menahan spinner login
    trackUserSessionInBackground(authData.session?.access_token);

    return {
      success: true,
      user,
      profile,
    };
  },

  /**
   * Pendaftaran akun baru pengurus DPM FASILKOM (Approval Workflow)
   */
  async register({ name, nim, ormawaId = 'dpm', role, email, gmail, username, password }) {
    if (!isSupabaseConfigured) {
      return { success: false, fallback: true, message: 'Supabase belum terkonfigurasi' };
    }

    const cleanEmail = (email || gmail || '').toLowerCase().trim();
    const cleanUsername = (username || (cleanEmail ? cleanEmail.split('@')[0] : '')).toLowerCase().trim();
    let normalizedRole = (role || '').toLowerCase().trim();
    if (normalizedRole === 'sekre') normalizedRole = 'sekretaris';

    // 1. Registrasi via RPC register_member (Bypass Email Rate Limit & Approval Workflow)
    try {
      let rpcRes = null;
      let rpcErr = null;

      const res = await supabase.rpc('register_member', {
        p_name: name.trim(),
        p_nim: nim.trim(),
        p_ormawa_id: 'dpm',
        p_role: normalizedRole,
        p_username: cleanUsername,
        p_password: password,
        p_email: cleanEmail,
        p_security_token: import.meta.env.VITE_DPM_SECURITY_TOKEN || 'DPM-FASILKOM-2026',
      });

      rpcRes = res.data;
      rpcErr = res.error;

      if (!rpcErr && rpcRes) {
        if (!rpcRes.success) {
          return { success: false, message: rpcRes.message };
        }

        const createdUserId = rpcRes.user_id || rpcRes.id;
        if (createdUserId) {
          try {
            await supabase
              .from('profiles')
              .update({
                email: cleanEmail,
                status: 'pending'
              })
              .eq('id', createdUserId);
          } catch (syncErr) {
            console.warn('[authService] Sync pending profile warning:', syncErr);
          }
        }

        return {
          success: true,
          status: 'pending',
          username: cleanUsername,
          name: name.trim(),
          nim: nim.trim(),
          ormawaId: 'dpm',
          role: normalizedRole,
          createdAt: new Date().toISOString(),
          message: 'Pendaftaran berhasil diajukan. Akun Anda sedang menunggu verifikasi dan persetujuan dari Pimpinan DPM FASILKOM.',
        };
      }
      if (rpcErr) {
        console.warn('[authService] RPC error:', rpcErr);
      }
    } catch (e) {
      console.warn('[authService] RPC register_member error, fallback ke signUp:', e);
    }

    // 2. Fallback standar signUp
    // Cek duplikasi NIM jika RPC gagal atau belum terinstall
    try {
      const { data: existingNim } = await supabase
        .from('profiles')
        .select('id')
        .eq('nim', nim.trim())
        .maybeSingle();

      if (existingNim) {
        return { 
          success: false, 
          message: 'NIM ini sudah terdaftar pada akun lain. 1 NIM hanya dapat digunakan untuk 1 akun pengurus.' 
        };
      }
    } catch (e) {
      console.warn('[authService] Pre-check NIM uniqueness warning:', e);
    }

    const targetEmail = cleanEmail || getVirtualEmail(cleanUsername);

    const { data, error } = await supabase.auth.signUp({
      email: targetEmail,
      password,
      options: {
        data: {
          email: targetEmail,
          gmail: targetEmail,
          username: cleanUsername,
          name: name.trim(),
          nim: nim.trim(),
          ormawa_id: ormawaId,
          role: normalizedRole,
        },
      },
    });

    if (error) {
      console.error('[authService] signUp error:', error);
      if (
        error.message.includes('User already registered') ||
        error.message.includes('already exists') ||
        error.message.includes('identity already exists')
      ) {
        return { success: false, message: 'Username ini sudah digunakan oleh pengurus lain.' };
      }
      if (
        error.message.toLowerCase().includes('rate limit') ||
        error.code === 'over_email_send_rate_limit'
      ) {
        return {
          success: false,
          message: 'Batas email pendaftaran Supabase tercapai. Jalankan script SQL registrasi RPC di SQL Editor Supabase untuk bypass permanen.',
        };
      }
      if (error.message.toLowerCase().includes('invalid') && error.message.toLowerCase().includes('email')) {
        return { success: false, message: 'Format identitas pendaftaran ditolak oleh sistem autentikasi.' };
      }
      return { success: false, message: error.message };
    }

    return {
      success: true,
      status: 'pending',
      username: cleanUsername,
      name: name.trim(),
      nim: nim.trim(),
      ormawaId: 'dpm',
      role,
      createdAt: new Date().toISOString(),
      user: data.user,
      message: 'Pendaftaran berhasil diajukan. Akun Anda sedang menunggu verifikasi dan persetujuan dari Pimpinan DPM FASILKOM.',
    };
  },

  /**
   * Cek status pendaftaran mandiri (Self-Service Registration Tracking)
   */
  async checkAccountStatus(identifier) {
    if (!isSupabaseConfigured || !identifier || identifier.trim().length < 3) {
      return { found: false, message: 'Masukkan minimal 3 karakter username atau NIM.' };
    }

    const clean = identifier.toLowerCase().trim();

    // 1. Coba melalui RPC check_registration_status
    try {
      const { data: rpcData, error: rpcErr } = await supabase.rpc('check_registration_status', {
        p_identifier: clean,
      });

      if (!rpcErr && rpcData) {
        return rpcData;
      }
    } catch (e) {
      console.warn('[authService] RPC check_registration_status error, fallback ke query:', e);
    }

    // 2. Fallback query langsung ke profiles
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('username, name, nim, ormawa_id, role, status, rejection_reason, ticket_number, created_at')
        .or(`username.ilike.${clean},nim.ilike.${clean}`)
        .maybeSingle();

      if (error || !data) {
        return { found: false, message: 'Pengajuan akun dengan username atau NIM tersebut tidak ditemukan.' };
      }

      return {
        found: true,
        username: data.username,
        name: data.name,
        nim: data.nim,
        ormawa_id: data.ormawa_id,
        role: data.role,
        status: data.status,
        rejection_reason: data.rejection_reason,
        ticket_number: data.ticket_number,
        created_at: data.created_at,
      };
    } catch {
      return { found: false, message: 'Gagal memeriksa status. Silakan periksa koneksi Anda.' };
    }
  },

  /**
   * Logout user & deactive current session
   */
  async logout() {
    if (!isSupabaseConfigured) return;
    try {
      await supabase.auth.signOut();
    } catch (err) {
      console.error('[authService] Logout error:', err);
    }
  },

  /**
   * Ambil sesi dan profil user saat ini
   */
  async getCurrentUser() {
    if (!isSupabaseConfigured) return null;

    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !session?.user) return null;

    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', session.user.id)
      .single();

    return profile ? { user: session.user, profile } : null;
  },

  /**
   * Reset password manual untuk pengurus oleh Admin DPM
   */
  async resetPasswordByAdmin(targetUserId, newPassword) {
    if (!isSupabaseConfigured) return { success: false };

    const { error } = await supabase.rpc('admin_reset_user_password', {
      p_user_id: targetUserId,
      p_new_password: newPassword,
    });

    if (error) return { success: false, message: error.message };
    return { success: true };
  },

  /**
   * Persetujuan akun pengurus baru oleh Pimpinan DPM dan penetapan jabatan resmi
   */
  async approveUser(userId, assignedRole) {
    if (!isSupabaseConfigured || !userId) return { success: true };
    try {
      const updateData = { 
        status: 'approved',
        updated_at: new Date().toISOString()
      };
      if (assignedRole) {
        let normalized = (assignedRole || '').toLowerCase().trim();
        if (normalized === 'sekre') normalized = 'sekretaris';
        updateData.role = normalized;
      }
      const { data, error } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('id', userId);

      if (error) return { success: false, message: error.message };
      return { success: true, data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  /**
   * Penolakan akun pengurus baru oleh Pimpinan DPM dengan alasan resmi
   */
  async rejectUser(userId, reason = 'Tidak memenuhi kriteria keanggotaan DPM') {
    if (!isSupabaseConfigured || !userId) return { success: true };
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({ 
          status: 'rejected', 
          rejection_reason: reason,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId);

      if (error) return { success: false, message: error.message };
      return { success: true, data };
    } catch (e) {
      return { success: false, message: e.message };
    }
  },

  /**
   * Verifikasi identitas pengurus untuk Lupa Password (berdasarkan NIM & Alamat Gmail)
   */
  async verifyResetIdentity(nim, email) {
    const cleanNim = (nim || '').trim();
    const cleanEmail = (email || '').toLowerCase().trim();

    if (!cleanNim || !cleanEmail) {
      return { success: false, message: 'NIM dan Alamat Gmail wajib diisi.' };
    }

    if (!isSupabaseConfigured) {
      return { success: true, fallback: true };
    }

    try {
      // 1. Coba panggil RPC verify_reset_identity
      const { data: rpcData, error: rpcErr } = await supabase.rpc('verify_reset_identity', {
        p_nim: cleanNim,
        p_email: cleanEmail
      });

      if (!rpcErr && rpcData) {
        return rpcData;
      }
    } catch (e) {
      console.warn('[authService] RPC verify_reset_identity error, fallback ke query:', e);
    }

    // 2. Fallback query langsung ke profiles
    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('id, name, nim, email, role, status, rejection_reason')
        .eq('nim', cleanNim)
        .maybeSingle();

      if (error || !profile) {
        return { success: false, message: 'Kombinasi NIM dan Alamat Gmail tidak cocok dengan data pengurus terdaftar.' };
      }

      if (profile.email && profile.email.toLowerCase() !== cleanEmail) {
        return { success: false, message: 'Alamat Gmail tidak cocok dengan data pemilik NIM ini.' };
      }

      if (profile.status === 'rejected') {
        return {
          success: false,
          status: 'rejected',
          message: `Akun ini ditolak oleh Pimpinan DPM. Alasan: ${profile.rejection_reason || 'Tidak memenuhi kriteria.'}`
        };
      }

      return {
        success: true,
        name: profile.name,
        nim: profile.nim,
        email: profile.email,
        role: profile.role,
        status: profile.status
      };
    } catch (err) {
      return { success: false, message: err.message || 'Gagal memverifikasi identitas pengurus.' };
    }
  },

  /**
   * Reset Kata Sandi Baru secara Mandiri (Self-Service Reset Password)
   */
  async resetPassword({ nim, email, newPassword }) {
    const cleanNim = (nim || '').trim();
    const cleanEmail = (email || '').toLowerCase().trim();

    if (!cleanNim || !cleanEmail || !newPassword) {
      return { success: false, message: 'Semua data verifikasi dan kata sandi baru wajib diisi.' };
    }

    if (newPassword.length < 6) {
      return { success: false, message: 'Kata sandi baru minimal harus 6 karakter.' };
    }

    if (!isSupabaseConfigured) {
      return { success: true, message: 'Kata sandi berhasil diperbarui (Mode Offline).' };
    }

    // 1. Prioritas: RPC reset_member_password
    try {
      const { data: rpcRes, error: rpcErr } = await supabase.rpc('reset_member_password', {
        p_nim: cleanNim,
        p_email: cleanEmail,
        p_new_password: newPassword
      });

      if (!rpcErr && rpcRes) {
        return rpcRes;
      }
      if (rpcErr) {
        console.warn('[authService] RPC reset_member_password warning:', rpcErr);
      }
    } catch (e) {
      console.warn('[authService] RPC reset_member_password exception:', e);
    }

    // 2. Fallback: kirim email reset password Supabase jika RPC belum terpasang
    try {
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/login`
      });

      if (resetErr) {
        return { success: false, message: 'Gagal memperbarui sandi: ' + resetErr.message };
      }

      return {
        success: true,
        message: 'Tautan pemulihan kata sandi telah dikirimkan ke alamat Gmail Anda.'
      };
    } catch (err) {
      return { success: false, message: err.message || 'Gagal memproses reset kata sandi.' };
    }
  },

  /**
   * Helper pembersihan akun uji coba Wakil DPM
   */
  async cleanupWakilDpm() {
    if (!isSupabaseConfigured) return;
    try {
      await supabase.rpc('cleanup_wakil_dpm');
    } catch {
      try {
        await supabase.from('profiles').delete().match({ ormawa_id: 'dpm', role: 'wakil' });
      } catch {
        // ignore
      }
    }
  },
};


