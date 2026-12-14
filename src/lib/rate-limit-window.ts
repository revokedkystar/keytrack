export type WindowState = { count: number; windowStart: Date };

export type RateLimitRule = { limit: number; windowMs: number };

export const RATE_LIMITS = {
  presign: { limit: 120, windowMs: 10 * 60_000 },
} as const satisfies Record<string, RateLimitRule>;

export type RateLimitScope = keyof typeof RATE_LIMITS;

/** Fixed-window counter: a window that has ended starts again from one. Pure for unit tests. */
export function nextWindowState(
  previous: WindowState | null,
  now: Date,
  rule: RateLimitRule,
): WindowState & { isLimited: boolean; retryAfterSeconds: number } {
  const isExpired = !previous || now.getTime() - previous.windowStart.getTime() >= rule.windowMs;
  const state: WindowState = isExpired
    ? { count: 1, windowStart: now }
    : { count: previous.count + 1, windowStart: previous.windowStart };
  const retryAfterMs = state.windowStart.getTime() + rule.windowMs - now.getTime();
  return {
    ...state,
    isLimited: state.count > rule.limit,
    retryAfterSeconds: Math.max(1, Math.ceil(retryAfterMs / 1000)),
  };
}
