import type { z } from "zod";

export type FieldErrors = Record<string, string>;

export type Result<T> =
  { ok: true; data: T } | { ok: false; error: string; fieldErrors?: FieldErrors };

/** An error whose message is written for the reader and safe to show in the UI. */
export class UserFacingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserFacingError";
  }
}

export const GENERIC_ERROR = "Something went wrong while saving. Try again in a moment.";
export const INVALID_INPUT_ERROR = "Some fields need attention.";

export function ok<T>(data: T): Result<T> {
  return { ok: true, data };
}

export function fail(error: string, fieldErrors?: FieldErrors): Result<never> {
  return fieldErrors ? { ok: false, error, fieldErrors } : { ok: false, error };
}

export function toFieldErrors(error: z.ZodError): FieldErrors {
  const fieldErrors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    fieldErrors[key] ??= issue.message;
  }
  return fieldErrors;
}

/**
 * Maps anything thrown inside an action to a safe Result. Raw errors never reach the client, and
 * nothing about the failed input is logged (diary content must never appear in logs).
 */
export function toFailure(error: unknown): Result<never> {
  if (error instanceof UserFacingError) return fail(error.message);
  return fail(GENERIC_ERROR);
}
