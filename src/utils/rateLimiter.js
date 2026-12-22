// AUDITMAWA - Persistent Sliding-Window Rate Limiter & Cooldown Engine

const STORAGE_PREFIX = 'auditmawa_rl_v1:';
const memoryFallback = new Map();

export const RATE_LIMIT_POLICIES = {
  LOGIN: {
    maxAttempts: 5,
    windowMs: 5 * 60 * 1000, // 5 menit
    lockoutMs: 5 * 60 * 1000, // 5 menit kunci setelah 5x gagal
    minIntervalMs: 1500, // jeda minimal 1.5 detik antar percobaan
    label: 'login',
  },
  REGISTER: {
    maxAttempts: 3,
    windowMs: 10 * 60 * 1000, // 10 menit
    lockoutMs: 10 * 60 * 1000, // 10 menit kunci
    minIntervalMs: 5000, // jeda minimal 5 detik antar submit
    label: 'pendaftaran',
  },
  PASSWORD_RESET: {
    maxAttempts: 5,
    windowMs: 10 * 60 * 1000, // 10 menit
    lockoutMs: 10 * 60 * 1000, // 10 menit kunci
    minIntervalMs: 3000, // jeda minimal 3 detik antar percobaan
    label: 'verifikasi pemulihan sandi',
  },
  FORM_MUTATION: {
    maxAttempts: 12,
    windowMs: 60 * 1000, // 1 menit
    lockoutMs: 30 * 1000, // 30 detik kunci jika spam
    minIntervalMs: 5000, // throttle wajib 5 detik antar submit form
    label: 'pengiriman data',
  },
};

function readBucket(bucketKey) {
  const key = `${STORAGE_PREFIX}${bucketKey}`;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.attempts)) {
          return {
            attempts: parsed.attempts.filter((ts) => typeof ts === 'number'),
            lockedUntil: typeof parsed.lockedUntil === 'number' ? parsed.lockedUntil : 0,
            lastAttemptAt: typeof parsed.lastAttemptAt === 'number' ? parsed.lastAttemptAt : 0,
          };
        }
      }
    }
  } catch {
    // fallback ke memori jika localStorage diblokir
  }

  return memoryFallback.get(key) || { attempts: [], lockedUntil: 0, lastAttemptAt: 0 };
}

function writeBucket(bucketKey, record) {
  const key = `${STORAGE_PREFIX}${bucketKey}`;
  memoryFallback.set(key, record);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(key, JSON.stringify(record));
    }
  } catch {
    // abaikan jika kuota storage penuh
  }
}

function clearBucket(bucketKey) {
  const key = `${STORAGE_PREFIX}${bucketKey}`;
  memoryFallback.delete(key);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // abaikan
  }
}

export function formatCooldown(seconds) {
  const safe = Math.max(1, Math.ceil(Number(seconds) || 0));
  if (safe < 60) return `${safe} detik`;
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return secs > 0 ? `${mins} menit ${secs} detik` : `${mins} menit`;
}

export function checkRateLimit(bucketKey, policy = RATE_LIMIT_POLICIES.FORM_MUTATION, now = Date.now()) {
  const state = readBucket(bucketKey);
  const windowStart = now - policy.windowMs;
  const activeAttempts = state.attempts.filter((ts) => ts > windowStart);

  // 1. Cek lockout penuh
  if (state.lockedUntil > now) {
    const retryAfterMs = state.lockedUntil - now;
    const retryAfterSec = Math.ceil(retryAfterMs / 1000);
    return {
      allowed: false,
      reason: 'locked',
      remainingAttempts: 0,
      retryAfterMs,
      retryAfterSec,
      message: `Terlalu banyak percobaan ${policy.label}. Silakan tunggu ${formatCooldown(retryAfterSec)} sebelum mencoba lagi.`,
    };
  }

  // 2. Cek jeda minimum antar submit (throttle)
  if (policy.minIntervalMs > 0 && state.lastAttemptAt > 0) {
    const elapsed = now - state.lastAttemptAt;
    if (elapsed < policy.minIntervalMs) {
      const retryAfterMs = policy.minIntervalMs - elapsed;
      const retryAfterSec = Math.ceil(retryAfterMs / 1000);
      return {
        allowed: false,
        reason: 'throttle',
        remainingAttempts: Math.max(0, policy.maxAttempts - activeAttempts.length),
        retryAfterMs,
        retryAfterSec,
        message: `Mohon tunggu ${formatCooldown(retryAfterSec)} sebelum melakukan ${policy.label} kembali.`,
      };
    }
  }

  // 3. Cek kuota percobaan dalam jendela waktu
  if (activeAttempts.length >= policy.maxAttempts) {
    const lockedUntil = now + policy.lockoutMs;
    writeBucket(bucketKey, {
      attempts: activeAttempts,
      lockedUntil,
      lastAttemptAt: state.lastAttemptAt,
    });
    const retryAfterSec = Math.ceil(policy.lockoutMs / 1000);
    return {
      allowed: false,
      reason: 'locked',
      remainingAttempts: 0,
      retryAfterMs: policy.lockoutMs,
      retryAfterSec,
      message: `Batas percobaan ${policy.label} tercapai. Akses ditunda selama ${formatCooldown(retryAfterSec)}.`,
    };
  }

  return {
    allowed: true,
    reason: 'ok',
    remainingAttempts: Math.max(0, policy.maxAttempts - activeAttempts.length),
    retryAfterMs: 0,
    retryAfterSec: 0,
    message: '',
  };
}

export function recordRateLimitAttempt(
  bucketKey,
  policy = RATE_LIMIT_POLICIES.FORM_MUTATION,
  now = Date.now()
) {
  const state = readBucket(bucketKey);
  const windowStart = now - policy.windowMs;
  const activeAttempts = state.attempts.filter((ts) => ts > windowStart);
  activeAttempts.push(now);

  const hitLimit = activeAttempts.length >= policy.maxAttempts;
  const lockedUntil = hitLimit ? now + policy.lockoutMs : 0;

  writeBucket(bucketKey, {
    attempts: activeAttempts,
    lockedUntil,
    lastAttemptAt: now,
  });

  if (hitLimit) {
    const retryAfterSec = Math.ceil(policy.lockoutMs / 1000);
    return {
      allowed: false,
      reason: 'locked',
      remainingAttempts: 0,
      retryAfterMs: policy.lockoutMs,
      retryAfterSec,
      message: `Terlalu banyak percobaan ${policy.label}. Silakan tunggu ${formatCooldown(retryAfterSec)} sebelum mencoba lagi.`,
    };
  }

  const remainingAttempts = Math.max(0, policy.maxAttempts - activeAttempts.length);
  return {
    allowed: true,
    reason: 'recorded',
    remainingAttempts,
    retryAfterMs: policy.minIntervalMs || 0,
    retryAfterSec: Math.ceil((policy.minIntervalMs || 0) / 1000),
    message: '',
  };
}

export function resetRateLimit(bucketKey) {
  clearBucket(bucketKey);
}
