type Bucket = { count: number; resetAt: number };

const store: Map<string, Bucket> =
  (globalThis as { __taskhubRateLimit?: Map<string, Bucket> }).__taskhubRateLimit ??
  new Map();

(globalThis as { __taskhubRateLimit?: Map<string, Bucket> }).__taskhubRateLimit = store;

let lastCleanup = Date.now();

export type RateLimitResult = {
  success: boolean;
  remaining: number;
  resetAt: number;
  retryAfterSeconds: number;
};

export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();

  if (now - lastCleanup > 60_000) {
    for (const [k, v] of store) {
      if (v.resetAt < now) store.delete(k);
    }
    lastCleanup = now;
  }

  const existing = store.get(key);
  if (!existing || existing.resetAt < now) {
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { success: true, remaining: limit - 1, resetAt: now + windowMs, retryAfterSeconds: 0 };
  }

  existing.count += 1;
  const remaining = Math.max(0, limit - existing.count);
  return {
    success: existing.count <= limit,
    remaining,
    resetAt: existing.resetAt,
    retryAfterSeconds: Math.ceil((existing.resetAt - now) / 1000),
  };
}

export function resetRateLimit(key: string) {
  store.delete(key);
}

export function clientIp(req: Request) {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}
