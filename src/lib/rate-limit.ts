import "server-only";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb } from "@/lib/db";
import { rateLimits } from "@/lib/db/schema";
import { RATE_LIMITS, nextWindowState, type RateLimitScope } from "@/lib/rate-limit-window";

export type RateLimitOutcome = { isLimited: boolean; retryAfterSeconds: number };

async function clientFingerprint(): Promise<string> {
  const requestHeaders = await headers();
  const forwarded = requestHeaders.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = forwarded || requestHeaders.get("x-real-ip") || "unknown";
  // Hashed so raw IP addresses are never stored.
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip));
  return Buffer.from(digest).toString("base64url").slice(0, 32);
}

/**
 * Postgres-backed so limits hold across serverless instances. The row lock serialises concurrent
 * attempts from the same client.
 */
export async function checkRateLimit(scope: RateLimitScope): Promise<RateLimitOutcome> {
  const key = `${scope}:${await clientFingerprint()}`;
  const rule = RATE_LIMITS[scope];
  const now = new Date();

  return getDb().transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(rateLimits)
      .where(eq(rateLimits.key, key))
      .for("update");
    const next = nextWindowState(existing ?? null, now, rule);
    await tx
      .insert(rateLimits)
      .values({ key, count: next.count, windowStart: next.windowStart })
      .onConflictDoUpdate({
        target: rateLimits.key,
        set: { count: next.count, windowStart: next.windowStart },
      });
    return { isLimited: next.isLimited, retryAfterSeconds: next.retryAfterSeconds };
  });
}
