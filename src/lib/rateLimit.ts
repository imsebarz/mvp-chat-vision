type Entry = { count: number; expires: number };
const store = new Map<string, Entry>();

const WINDOW_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10);
const LIMIT = parseInt(process.env.RATE_LIMIT_REQUESTS || '100', 10);

export function rateLimit(key: string) {
  const now = Date.now();
  const entry = store.get(key);
  if (!entry || entry.expires < now) {
    store.set(key, { count: 1, expires: now + WINDOW_MS });
    return { allowed: true, remaining: LIMIT - 1 };
  }
  if (entry.count >= LIMIT) {
    return { allowed: false, remaining: 0 };
  }
  entry.count++;
  return { allowed: true, remaining: LIMIT - entry.count };
}
