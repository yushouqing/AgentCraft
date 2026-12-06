import { describe, expect, it } from 'vitest';
import { createRateLimiter } from '../src/lib/proxy/rate-limit';

describe('createRateLimiter (in-memory fallback)', () => {
  it('enforces per-IP sliding window limit and blocks excess requests', async () => {
    const limiter = createRateLimiter({ maxRequests: 2, windowMs: 60_000 });
    expect((await limiter.check('1.2.3.4')).allowed).toBe(true);
    expect((await limiter.check('1.2.3.4')).allowed).toBe(true);
    expect((await limiter.check('1.2.3.4')).allowed).toBe(false);
    expect((await limiter.check('5.6.7.8')).allowed).toBe(true);
  });
});
