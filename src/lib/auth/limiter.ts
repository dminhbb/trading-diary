interface LimiterOptions {
  max: number;
  windowMs: number;
  now?: () => number;
}

/** Đếm số lần sai theo khoá trong một cửa sổ thời gian. Lưu trong bộ nhớ của từng instance. */
export function createFailureLimiter({ max, windowMs, now = Date.now }: LimiterOptions) {
  const entries = new Map<string, { count: number; resetAt: number }>();

  function current(key: string) {
    const entry = entries.get(key);
    if (entry && entry.resetAt <= now()) {
      entries.delete(key);
      return undefined;
    }
    return entry;
  }

  return {
    isBlocked(key: string): boolean {
      return (current(key)?.count ?? 0) >= max;
    },
    recordFailure(key: string): void {
      const entry = current(key);
      if (entry) entry.count += 1;
      else entries.set(key, { count: 1, resetAt: now() + windowMs });
    },
  };
}
