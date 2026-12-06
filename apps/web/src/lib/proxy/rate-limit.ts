import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetMs: number;
}

export interface RateLimiter {
  check(ip: string): Promise<RateLimitResult>;
}

export interface RateLimiterConfig {
  upstashUrl?: string;
  upstashToken?: string;
  maxRequests?: number;
  windowMs?: number;
}

export function createRateLimiter(config: RateLimiterConfig = {}): RateLimiter {
  const maxRequests = config.maxRequests ?? 30;
  const windowMs = config.windowMs ?? 60_000;

  if (config.upstashUrl && config.upstashToken) {
    const redis = new Redis({
      url: config.upstashUrl,
      token: config.upstashToken,
    });
    const windowSec = Math.max(1, Math.round(windowMs / 1000));
    const ratelimit = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(maxRequests, `${windowSec} s`),
      prefix: 'agentcraft:llm-proxy',
    });

    return {
      async check(ip: string): Promise<RateLimitResult> {
        const res = await ratelimit.limit(ip || 'anonymous');
        return {
          allowed: res.success,
          remaining: res.remaining,
          resetMs: Math.max(0, res.reset - Date.now()),
        };
      },
    };
  }

  // Graceful in-memory sliding window fallback (bounded to 10,000 tracked IPs)
  const buckets = new Map<string, number[]>();
  const MAX_KEYS = 10_000;

  return {
    async check(ip: string): Promise<RateLimitResult> {
      const key = ip || 'anonymous';
      const now = Date.now();
      const cutoff = now - windowMs;

      if (!buckets.has(key) && buckets.size >= MAX_KEYS) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey !== undefined) buckets.delete(oldestKey);
      }

      const timestamps = (buckets.get(key) ?? []).filter((t) => t > cutoff);
      if (timestamps.length >= maxRequests) {
        buckets.set(key, timestamps);
        return {
          allowed: false,
          remaining: 0,
          resetMs: Math.max(0, timestamps[0] + windowMs - now),
        };
      }

      timestamps.push(now);
      buckets.set(key, timestamps);
      return {
        allowed: true,
        remaining: Math.max(0, maxRequests - timestamps.length),
        resetMs: windowMs,
      };
    },
  };
}
