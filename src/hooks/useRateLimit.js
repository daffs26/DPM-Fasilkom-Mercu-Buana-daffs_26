import { useState, useEffect, useCallback } from 'react';
import {
  checkRateLimit,
  recordRateLimitAttempt,
  resetRateLimit,
  formatCooldown,
} from '@/utils/rateLimiter';

/**
 * Hook React untuk menerapkan rate limiter persisten + hitung mundur live di tombol/form
 */
export function useRateLimit(bucketKey, policy) {
  const [cooldownSec, setCooldownSec] = useState(() => {
    const initial = checkRateLimit(bucketKey, policy);
    return initial.allowed ? 0 : initial.retryAfterSec;
  });

  const isBlocked = cooldownSec > 0;

  useEffect(() => {
    if (!isBlocked) return undefined;

    const timer = setInterval(() => {
      const status = checkRateLimit(bucketKey, policy);
      setCooldownSec(status.allowed ? 0 : status.retryAfterSec);
    }, 1000);

    return () => clearInterval(timer);
  }, [bucketKey, policy, isBlocked]);

  const check = useCallback(() => {
    const status = checkRateLimit(bucketKey, policy);
    if (!status.allowed) {
      setCooldownSec(status.retryAfterSec);
    } else if (cooldownSec > 0) {
      setCooldownSec(0);
    }
    return status;
  }, [bucketKey, policy, cooldownSec]);

  const recordAttempt = useCallback(() => {
    const status = recordRateLimitAttempt(bucketKey, policy);
    if (!status.allowed || status.retryAfterSec > 0) {
      setCooldownSec(status.retryAfterSec);
    }
    return status;
  }, [bucketKey, policy]);

  const reset = useCallback(() => {
    resetRateLimit(bucketKey);
    setCooldownSec(0);
  }, [bucketKey]);

  return {
    cooldownSec,
    isBlocked,
    check,
    recordAttempt,
    reset,
    cooldownLabel: isBlocked ? formatCooldown(cooldownSec) : '',
  };
}

export default useRateLimit;
