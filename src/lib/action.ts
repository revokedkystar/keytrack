import "server-only";
import { revalidatePath, updateTag } from "next/cache";
import type { z } from "zod";
import type { CacheTag } from "@/lib/db/queries/tags";
import { INVALID_INPUT_ERROR, fail, ok, toFailure, toFieldErrors, type Result } from "@/lib/result";

export type Invalidation = {
  /** Routes to re-render, e.g. "/" and "/progress" after a progress change. */
  paths: readonly string[];
  /** Cache tags read by the affected 'use cache' queries. */
  tags: readonly CacheTag[];
};

/**
 * The one shape every Server Action follows: validate with Zod, mutate,
 * revalidate, return a typed Result. Raw errors never reach the client.
 */
export async function runAction<S extends z.ZodType, T>(
  schema: S,
  input: unknown,
  invalidation: Invalidation,
  mutate: (data: z.infer<S>) => Promise<T>,
): Promise<Result<T>> {
  try {
    const parsed = schema.safeParse(input);
    if (!parsed.success) return fail(INVALID_INPUT_ERROR, toFieldErrors(parsed.error));
    const data = await mutate(parsed.data);
    for (const tag of invalidation.tags) updateTag(tag);
    for (const path of invalidation.paths) {
      if (path.includes("[")) revalidatePath(path, "page");
      else revalidatePath(path);
    }
    return ok(data);
  } catch (error) {
    return toFailure(error);
  }
}
