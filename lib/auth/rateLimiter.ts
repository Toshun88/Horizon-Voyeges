export interface RateLimitConfig {
  windowMs: number;
  maxAttempts: number;
  captchaThreshold?: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  requiresCaptcha: boolean;
}

interface BucketEntry {
  timestamps: number[];
}

const memoryBuckets = new Map<string, BucketEntry>();

export const RATE_LIMIT_POLICIES: Record<string, RateLimitConfig> = {
  SIGNUP_IP: { windowMs: 15 * 60 * 1000, maxAttempts: 10, captchaThreshold: 4 },
  LOGIN_IP: { windowMs: 15 * 60 * 1000, maxAttempts: 15, captchaThreshold: 5 },
  LOGIN_ACCOUNT: { windowMs: 15 * 60 * 1000, maxAttempts: 6, captchaThreshold: 3 },
  OTP_COOLDOWN: { windowMs: 60 * 1000, maxAttempts: 1 }, // 60s resend cooldown
  OTP_DAILY_PHONE: { windowMs: 24 * 60 * 60 * 1000, maxAttempts: 10, captchaThreshold: 4 },
  OTP_DAILY_IP: { windowMs: 24 * 60 * 60 * 1000, maxAttempts: 25, captchaThreshold: 8 },
  OTP_VERIFY: { windowMs: 10 * 60 * 1000, maxAttempts: 8, captchaThreshold: 4 },
  PASSWORD_RESET: { windowMs: 30 * 60 * 1000, maxAttempts: 5, captchaThreshold: 2 },
  EMAIL_VERIFY: { windowMs: 15 * 60 * 1000, maxAttempts: 5 },
};

/**
 * Checks and records an attempt in the sliding-window rate limiter.
 * Uses in-memory sliding window in development / single-node, ready for Redis adapter injection.
 */
export function checkRateLimit(
  policyName: keyof typeof RATE_LIMIT_POLICIES,
  identifier: string,
  now = Date.now()
): RateLimitResult {
  const policy = RATE_LIMIT_POLICIES[policyName] || { windowMs: 60000, maxAttempts: 10 };
  const key = `${policyName}:${identifier}`;

  const existing = memoryBuckets.get(key) || { timestamps: [] };
  const windowStart = now - policy.windowMs;

  // Prune expired timestamps
  const activeTimestamps = existing.timestamps.filter((ts) => ts > windowStart);

  if (activeTimestamps.length >= policy.maxAttempts) {
    const oldestInWindow = activeTimestamps[0] || now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldestInWindow + policy.windowMs - now) / 1000));
    memoryBuckets.set(key, { timestamps: activeTimestamps });
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds,
      requiresCaptcha: true,
    };
  }

  activeTimestamps.push(now);
  memoryBuckets.set(key, { timestamps: activeTimestamps });

  const remaining = Math.max(0, policy.maxAttempts - activeTimestamps.length);
  const requiresCaptcha = policy.captchaThreshold
    ? activeTimestamps.length >= policy.captchaThreshold
    : false;

  return {
    allowed: true,
    remaining,
    retryAfterSeconds: 0,
    requiresCaptcha,
  };
}

/**
 * Resets a rate-limit bucket (e.g. after successful login or test cleanup)
 */
export function resetRateLimit(policyName: keyof typeof RATE_LIMIT_POLICIES, identifier: string): void {
  memoryBuckets.delete(`${policyName}:${identifier}`);
}

/**
 * Clears all rate-limit buckets (used in unit tests)
 */
export function clearAllRateLimits(): void {
  memoryBuckets.clear();
}
