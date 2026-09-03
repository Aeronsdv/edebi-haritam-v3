/**
 * In-memory sliding window rate limiter for API endpoints (e.g. Chat & DMs)
 */

interface RateLimitRecord {
  timestamps: number[];
}

const rateLimitStore = new Map<string, RateLimitRecord>();

// Cleanup stale entries every 2 minutes
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    for (const [key, record] of rateLimitStore.entries()) {
      const validTimestamps = record.timestamps.filter((ts) => now - ts < 60000);
      if (validTimestamps.length === 0) {
        rateLimitStore.delete(key);
      } else {
        record.timestamps = validTimestamps;
      }
    }
  }, 120000);
}

export interface RateLimitOptions {
  maxRequests: number; // e.g. 5 requests
  windowMs: number;    // e.g. in 3000ms (3 seconds)
  minIntervalMs?: number; // minimum gap between two requests (e.g. 300ms)
}

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  resetMs: number;
  resetSeconds: number;
  error?: string;
}

export function checkRateLimit(
  identifier: string,
  options: RateLimitOptions = { maxRequests: 5, windowMs: 3000, minIntervalMs: 300 }
): RateLimitResult {
  const now = Date.now();
  const { maxRequests, windowMs, minIntervalMs = 0 } = options;

  let record = rateLimitStore.get(identifier);
  if (!record) {
    record = { timestamps: [] };
    rateLimitStore.set(identifier, record);
  }

  // Filter timestamps within the current sliding window
  record.timestamps = record.timestamps.filter((ts) => now - ts < windowMs);

  // Check minimum interval between consecutive requests
  if (minIntervalMs > 0 && record.timestamps.length > 0) {
    const lastTimestamp = record.timestamps[record.timestamps.length - 1];
    const diff = now - lastTimestamp;
    if (diff < minIntervalMs) {
      const waitMs = minIntervalMs - diff;
      const resetSeconds = Math.max(1, Math.ceil(waitMs / 1000));
      return {
        success: false,
        limit: maxRequests,
        remaining: 0,
        resetMs: waitMs,
        resetSeconds,
        error: "Çok hızlı mesaj gönderiyorsunuz. Lütfen biraz yavaşlayın.",
      };
    }
  }

  // Check max requests in the sliding window
  if (record.timestamps.length >= maxRequests) {
    const oldestTimestamp = record.timestamps[0];
    const resetMs = Math.max(0, windowMs - (now - oldestTimestamp));
    const resetSeconds = Math.max(1, Math.ceil(resetMs / 1000));
    return {
      success: false,
      limit: maxRequests,
      remaining: 0,
      resetMs,
      resetSeconds,
      error: `Çok fazla mesaj gönderildi. Lütfen ${resetSeconds} saniye bekleyin.`,
    };
  }

  // Record this request
  record.timestamps.push(now);

  return {
    success: true,
    limit: maxRequests,
    remaining: maxRequests - record.timestamps.length,
    resetMs: windowMs,
    resetSeconds: Math.ceil(windowMs / 1000),
  };
}
