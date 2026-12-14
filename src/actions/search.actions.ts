"use server";

import { searchEverything, type SearchResult } from "@/lib/db/queries/search";
import { ok, toFailure, type Result } from "@/lib/result";
import { SEARCH_SCHEMA } from "@/lib/validators";

/** Read-only search across every module. */
export async function searchAll(input: unknown): Promise<Result<SearchResult[]>> {
  try {
    const parsed = SEARCH_SCHEMA.safeParse(input);
    if (!parsed.success) return ok([]);
    return ok(await searchEverything(parsed.data.q));
  } catch (error) {
    return toFailure(error);
  }
}
