"use server";

import { eq, not } from "drizzle-orm";
import { runAction, type Invalidation } from "@/lib/action";
import { getDb } from "@/lib/db";
import { diaryEntries } from "@/lib/db/schema";
import { CACHE_TAGS } from "@/lib/db/queries/tags";
import { UserFacingError, type Result } from "@/lib/result";
import { DIARY_ENTRY_SCHEMA, DIARY_ENTRY_UPDATE_SCHEMA, ID_SCHEMA } from "@/lib/validators";

const DIARY_INVALIDATION: Invalidation = {
  paths: ["/", "/diary", "/diary/[id]"],
  tags: [CACHE_TAGS.diary],
};

export async function createDiaryEntry(input: unknown): Promise<Result<{ id: string }>> {
  return runAction(DIARY_ENTRY_SCHEMA, input, DIARY_INVALIDATION, async (data) => {
    const [row] = await getDb()
      .insert(diaryEntries)
      .values({
        entryDate: data.entryDate,
        title: data.title,
        contentMd: data.contentMd,
        tags: [...new Set(data.tags)],
        isPinned: data.isPinned,
      })
      .returning({ id: diaryEntries.id });
    if (!row) throw new Error("Insert returned no row");
    return { id: row.id };
  });
}

export async function updateDiaryEntry(
  input: unknown,
): Promise<Result<{ id: string; updatedAt: string }>> {
  return runAction(
    DIARY_ENTRY_UPDATE_SCHEMA,
    input,
    DIARY_INVALIDATION,
    async ({ id, ...data }) => {
      const [row] = await getDb()
        .update(diaryEntries)
        .set({
          entryDate: data.entryDate,
          title: data.title,
          contentMd: data.contentMd,
          tags: [...new Set(data.tags)],
          isPinned: data.isPinned,
        })
        .where(eq(diaryEntries.id, id))
        .returning({ id: diaryEntries.id, updatedAt: diaryEntries.updatedAt });
      if (!row) throw new UserFacingError("This entry was deleted on another device.");
      return { id: row.id, updatedAt: row.updatedAt.toISOString() };
    },
  );
}

export async function deleteDiaryEntry(input: unknown): Promise<Result<{ id: string }>> {
  return runAction(ID_SCHEMA, input, DIARY_INVALIDATION, async ({ id }) => {
    const [row] = await getDb()
      .delete(diaryEntries)
      .where(eq(diaryEntries.id, id))
      .returning({ id: diaryEntries.id });
    if (!row) throw new UserFacingError("That entry was already deleted.");
    return { id: row.id };
  });
}

export async function togglePinDiaryEntry(
  input: unknown,
): Promise<Result<{ id: string; isPinned: boolean }>> {
  return runAction(ID_SCHEMA, input, DIARY_INVALIDATION, async ({ id }) => {
    const [row] = await getDb()
      .update(diaryEntries)
      .set({ isPinned: not(diaryEntries.isPinned) })
      .where(eq(diaryEntries.id, id))
      .returning({ id: diaryEntries.id, isPinned: diaryEntries.isPinned });
    if (!row) throw new UserFacingError("That entry no longer exists.");
    return row;
  });
}
