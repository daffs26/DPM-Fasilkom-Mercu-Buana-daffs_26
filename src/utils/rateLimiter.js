// AUDITMAWA - Persistent Sliding-Window Rate Limiter & Cooldown Engine

const STORAGE_PREFIX = 'auditmawa_rl_v1:';
const memoryFallback = new Map();
const EMPTY_BUCKET = { attempts: [], lockedUntil: 0, lastAttemptAt: 0 };

export const RATE_LIMIT_POLICIES = {
  LOGIN: {
    maxAttempts: 5,
    windowMs: 5 * 60 * 1000,
    lockoutMs: 5 * 60 * 1000,
    minIntervalMs: 1500,
    label: 'login',
  },
  REGISTER: {
    maxAttempts: 3,
    windowMs: 10 * 60 * 1000,
    lockoutMs: 10 * 60 * 1000,
    minIntervalMs: 5000,
    label: 'pendaftaran',
  },
  PASSWORD_RESET: {
    maxAttempts: 5,
    windowMs: 10 * 60 * 1000,
    lockoutMs: 10 * 60 * 1000,
    minIntervalMs: 3000,
    label: 'verifikasi pemulihan sandi',
  },
  FORM_MUTATION: {
    maxAttempts: 12,
    windowMs: 60 * 1000,
    lockoutMs: 30 * 1000,
    minIntervalMs: 5000,
    label: 'pengiriman data',
  },
};

function withStorage(fn) {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return fn(window.localStorage);
    }
  } catch {
    // Fallback ke memori jika localStorage diblokir/penuh
  }
  return null;
}

function readBucket(bucketKey) {
  const key = `${STORAGE_PREFIX}${bucketKey}`;
  const raw = withStorage((s) => s.getItem(key));
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.attempts)) {
        return {
          attempts: parsed.attempts.filter((ts) => typeof ts === 'number'),
          lockedUntil: typeof parsed.lockedUntil === 'number' ? parsed.lockedUntil : 0,
          lastAttemptAt: typeof parsed.lastAttemptAt === 'number' ? parsed.lastAttemptAt : 0,
        };
      }
    } catch {
      // Abaikan payload rusak
    }
  }
  return memoryFallback.get(key) || { ...EMPTY_BUCKET, attempts: [] };
}

function writeBucket(bucketKey, record) {
  const key = `${STORAGE_PREFIX}${bucketKey}`;
  memoryFallback.set(key, record);
  withStorage((s) => s.setItem(key, JSON.stringify(record)));
}

function clearBucket(bucketKey) {
  const key = `${STORAGE_PREFIX}${bucketKey}`;
  memoryFallback.delete(key);
  withStorage((s) => s.removeItem(key));
}

const pruneAttempts = (attempts, now, windowMs) => attempts.filter((ts) => ts > now - windowMs);

const buildResult = (allowed, reason, remainingAttempts, retryAfterMs, message = '') => ({
  allowed,
  reason,
  remainingAttempts,
  retryAfterMs,
  retryAfterSec: Math.ceil(retryAfterMs / 1000),
  message,
});

export function formatCooldown(seconds) {
  const safe = Math.max(1, Math.ceil(Number(seconds) || 0));
  if (safe < 60) return `${safe} detik`;
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return secs > 0 ? `${mins} menit ${secs} detik` : `${mins} menit`;
}

export function checkRateLimit(bucketKey, policy = RATE_LIMIT_POLICIES.FORM_MUTATION, now = Date.now()) {
  const state = readBucket(bucketKey);
  const activeAttempts = pruneAttempts(state.attempts, now, policy.windowMs);
  const remaining = Math.max(0, policy.maxAttempts - activeAttempts.length);

  if (state.lockedUntil > now) {
    const retryAfterMs = state.lockedUntil - now;
    return buildResult(
      false,
      'locked',
      0,
      retryAfterMs,
      `Terlalu banyak percobaan ${policy.label}. Silakan tunggu ${formatCooldown(Math.ceil(retryAfterMs / 1000))} sebelum mencoba lagi.`
    );
  }

  if (policy.minIntervalMs > 0 && state.lastAttemptAt > 0) {
    const elapsed = now - state.lastAttemptAt;
    if (elapsed < policy.minIntervalMs) {
      const retryAfterMs = policy.minIntervalMs - elapsed;
      return buildResult(
        false,
        'throttle',
        remaining,
        retryAfterMs,
        `Mohon tunggu ${formatCooldown(Math.ceil(retryAfterMs / 1000))} sebelum melakukan ${policy.label} kembali.`
      );
    }
  }

  if (activeAttempts.length >= policy.maxAttempts) {
    writeBucket(bucketKey, {
      attempts: activeAttempts,
      lockedUntil: now + policy.lockoutMs,
      lastAttemptAt: state.lastAttemptAt,
    });
    return buildResult(
      false,
      'locked',
      0,
      policy.lockoutMs,
      `Batas percobaan ${policy.label} tercapai. Akses ditunda selama ${formatCooldown(Math.ceil(policy.lockoutMs / 1000))}.`
    );
  }

  return buildResult(true, 'ok', remaining, 0);
}

export function recordRateLimitAttempt(
  bucketKey,
  policy = RATE_LIMIT_POLICIES.FORM_MUTATION,
  now = Date.now()
) {
  const state = readBucket(bucketKey);
  const activeAttempts = pruneAttempts(state.attempts, now, policy.windowMs);
  activeAttempts.push(now);

  const hitLimit = activeAttempts.length >= policy.maxAttempts;
  writeBucket(bucketKey, {
    attempts: activeAttempts,
    lockedUntil: hitLimit ? now + policy.lockoutMs : 0,
    lastAttemptAt: now,
  });

  if (hitLimit) {
    return buildResult(
      false,
      'locked',
      0,
      policy.lockoutMs,
      `Terlalu banyak percobaan ${policy.label}. Silakan tunggu ${formatCooldown(Math.ceil(policy.lockoutMs / 1000))} sebelum mencoba lagi.`
    );
  }

  return buildResult(
    true,
    'recorded',
    Math.max(0, policy.maxAttempts - activeAttempts.length),
    policy.minIntervalMs || 0
  );
}

export const resetRateLimit = (bucketKey) => clearBucket(bucketKey);
