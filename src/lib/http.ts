import "server-only";
import { NextResponse } from "next/server";
import type { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import type { RateLimitScope } from "@/lib/rate-limit-window";

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: string };

export function jsonOk<T>(data: T): NextResponse<ApiResult<T>> {
  return NextResponse.json({ ok: true, data }, { headers: { "Cache-Control": "no-store" } });
}

export function jsonError(
  error: string,
  status: number,
  headers?: HeadersInit,
): NextResponse<ApiResult<never>> {
  return NextResponse.json(
    { ok: false, error },
    { status, headers: { "Cache-Control": "no-store", ...headers } },
  );
}

export async function parseJsonBody<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<
  { ok: true; data: z.infer<T> } | { ok: false; response: NextResponse<ApiResult<never>> }
> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { ok: false, response: jsonError("The request could not be read. Try again.", 400) };
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Some fields need attention.";
    return { ok: false, response: jsonError(message, 400) };
  }
  return { ok: true, data: parsed.data };
}

/** Returns a 429 response when the caller is over the limit, otherwise null. */
export async function rateLimitOr429(
  scope: RateLimitScope,
): Promise<NextResponse<ApiResult<never>> | null> {
  const outcome = await checkRateLimit(scope);
  if (!outcome.isLimited) return null;
  const minutes = Math.ceil(outcome.retryAfterSeconds / 60);
  return jsonError(
    `Too many attempts. Wait ${minutes} ${minutes === 1 ? "minute" : "minutes"} and try again.`,
    429,
    { "Retry-After": String(outcome.retryAfterSeconds) },
  );
}
