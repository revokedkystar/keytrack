"use server";

import { eq } from "drizzle-orm";
import { runAction, type Invalidation } from "@/lib/action";
import { getDb } from "@/lib/db";
import { progressLogs } from "@/lib/db/schema";
import { recomputeCumulativeTotals } from "@/lib/db/progress-totals";
import { CACHE_TAGS } from "@/lib/db/queries/tags";
import { dayKeyToTimestamp } from "@/lib/progress-math";
import { UserFacingError, type Result } from "@/lib/result";
import {
  ID_SCHEMA,
  PROGRESS_LOG_SCHEMA,
  PROGRESS_LOG_UPDATE_SCHEMA,
  type ProgressLogInput,
} from "@/lib/validators";

const PROGRESS_INVALIDATION: Invalidation = {
  paths: ["/", "/progress"],
  tags: [CACHE_TAGS.progress],
};

function toColumns(data: ProgressLogInput): Omit<typeof progressLogs.$inferInsert, "id"> {
  return {
    date: dayKeyToTimestamp(data.date),
    category: data.category,
    title: data.title,
    isMilestone: data.isMilestone,
    skills: data.skills,
    notes: data.notes,
  };
}

export async function createProgressLog(input: unknown): Promise<Result<{ id: string }>> {
  return runAction(PROGRESS_LOG_SCHEMA, input, PROGRESS_INVALIDATION, async (data) =>
    getDb().transaction(async (tx) => {
      const [row] = await tx
        .insert(progressLogs)
        .values(toColumns(data))
        .returning({ id: progressLogs.id });
      if (!row) throw new Error("Insert returned no row");
      await recomputeCumulativeTotals(tx);
      return { id: row.id };
    }),
  );
}

export async function updateProgressLog(input: unknown): Promise<Result<{ id: string }>> {
  return runAction(
    PROGRESS_LOG_UPDATE_SCHEMA,
    input,
    PROGRESS_INVALIDATION,
    async ({ id, ...data }) =>
      getDb().transaction(async (tx) => {
        const [row] = await tx
          .update(progressLogs)
          .set(toColumns(data))
          .where(eq(progressLogs.id, id))
          .returning({ id: progressLogs.id });
        if (!row) throw new UserFacingError("That entry no longer exists. Refresh the page.");
        await recomputeCumulativeTotals(tx);
        return { id: row.id };
      }),
  );
}

export async function deleteProgressLog(input: unknown): Promise<Result<{ id: string }>> {
  return runAction(ID_SCHEMA, input, PROGRESS_INVALIDATION, async ({ id }) =>
    getDb().transaction(async (tx) => {
      const [row] = await tx
        .delete(progressLogs)
        .where(eq(progressLogs.id, id))
        .returning({ id: progressLogs.id });
      if (!row) throw new UserFacingError("That entry was already deleted.");
      await recomputeCumulativeTotals(tx);
      return { id: row.id };
    }),
  );
}
