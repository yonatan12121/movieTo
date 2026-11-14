interface AttemptRecord {
  count: number;
  firstAttempt: number;
  lockedUntil: number | null;
}

const MAX_FAILED_ATTEMPTS = 5;
const WINDOW_MS = 10 * 60 * 1000; // 10 minutes window
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes lockout

const ipAttemptStore = new Map<string, AttemptRecord>();

function cleanupOldEntries() {
  const now = Date.now();
  for (const [ip, record] of ipAttemptStore.entries()) {
    if (record.lockedUntil && now > record.lockedUntil) {
      ipAttemptStore.delete(ip);
    } else if (!record.lockedUntil && now - record.firstAttempt > WINDOW_MS) {
      ipAttemptStore.delete(ip);
    }
  }
}

export function checkRateLimit(ip: string): {
  allowed: boolean;
  remainingAttempts: number;
  lockedForSeconds?: number;
} {
  cleanupOldEntries();
  const now = Date.now();
  const record = ipAttemptStore.get(ip);

  if (!record) {
    return { allowed: true, remainingAttempts: MAX_FAILED_ATTEMPTS };
  }

  if (record.lockedUntil && now < record.lockedUntil) {
    const remainingSec = Math.ceil((record.lockedUntil - now) / 1000);
    return { allowed: false, remainingAttempts: 0, lockedForSeconds: remainingSec };
  }

  // If lock expired, reset
  if (record.lockedUntil && now >= record.lockedUntil) {
    ipAttemptStore.delete(ip);
    return { allowed: true, remainingAttempts: MAX_FAILED_ATTEMPTS };
  }

  return {
    allowed: true,
    remainingAttempts: Math.max(0, MAX_FAILED_ATTEMPTS - record.count),
  };
}

export function recordFailedAttempt(ip: string): {
  remainingAttempts: number;
  isLocked: boolean;
  lockedForSeconds?: number;
} {
  const now = Date.now();
  let record = ipAttemptStore.get(ip);

  if (!record || now - record.firstAttempt > WINDOW_MS) {
    record = { count: 1, firstAttempt: now, lockedUntil: null };
    ipAttemptStore.set(ip, record);
    return { remainingAttempts: MAX_FAILED_ATTEMPTS - 1, isLocked: false };
  }

  record.count += 1;

  if (record.count >= MAX_FAILED_ATTEMPTS) {
    record.lockedUntil = now + LOCKOUT_MS;
    return {
      remainingAttempts: 0,
      isLocked: true,
      lockedForSeconds: Math.ceil(LOCKOUT_MS / 1000),
    };
  }

  return {
    remainingAttempts: MAX_FAILED_ATTEMPTS - record.count,
    isLocked: false,
  };
}

export function resetAttempts(ip: string): void {
  ipAttemptStore.delete(ip);
}
