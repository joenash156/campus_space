/** In-memory sliding-window limiter. Counts are isolated to each serverless instance. */
const requests = new Map<string, number[]>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const cutoff = now - windowMs;

  // Remove expired timestamps and empty keys to keep the instance-local map bounded.
  for (const [storedKey, timestamps] of requests) {
    const active = timestamps.filter((timestamp) => timestamp > cutoff);
    if (active.length === 0) requests.delete(storedKey);
    else if (active.length !== timestamps.length) requests.set(storedKey, active);
  }

  if (limit <= 0 || windowMs <= 0) return false;
  const timestamps = requests.get(key) ?? [];
  if (timestamps.length >= limit) return false;

  timestamps.push(now);
  requests.set(key, timestamps);
  return true;
}