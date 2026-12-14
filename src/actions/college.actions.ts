"use server";

import { eq } from "drizzle-orm";
import { runAction, type Invalidation } from "@/lib/action";
import { getDb } from "@/lib/db";
import { collegeFiles, collegeItems } from "@/lib/db/schema";
import { CACHE_TAGS } from "@/lib/db/queries/tags";
import { UserFacingError, type Result } from "@/lib/result";
import { deleteObject, objectExists, presignGet } from "@/lib/storage";
import {
  ATTACH_COLLEGE_FILE_SCHEMA,
  COLLEGE_ITEM_SCHEMA,
  COLLEGE_ITEM_UPDATE_SCHEMA,
  ID_SCHEMA,
} from "@/lib/validators";

const COLLEGE_INVALIDATION: Invalidation = {
  paths: ["/", "/college", "/college/[id]"],
  tags: [CACHE_TAGS.college],
};

export async function createCollegeItem(input: unknown): Promise<Result<{ id: string }>> {
  return runAction(COLLEGE_ITEM_SCHEMA, input, COLLEGE_INVALIDATION, async (data) => {
    const [row] = await getDb()
      .insert(collegeItems)
      .values(data)
      .returning({ id: collegeItems.id });
    if (!row) throw new Error("Insert returned no row");
    return row;
  });
}

export async function updateCollegeItem(input: unknown): Promise<Result<{ id: string }>> {
  return runAction(
    COLLEGE_ITEM_UPDATE_SCHEMA,
    input,
    COLLEGE_INVALIDATION,
    async ({ id, ...data }) => {
      const [row] = await getDb()
        .update(collegeItems)
        .set(data)
        .where(eq(collegeItems.id, id))
        .returning({ id: collegeItems.id });
      if (!row) throw new UserFacingError("That item no longer exists. Refresh the page.");
      return row;
    },
  );
}

/** Deletes file objects first so a storage failure leaves the item intact and retryable. */
export async function deleteCollegeItem(input: unknown): Promise<Result<{ id: string }>> {
  return runAction(ID_SCHEMA, input, COLLEGE_INVALIDATION, async ({ id }) => {
    const db = getDb();
    const files = await db
      .select({ storageKey: collegeFiles.storageKey })
      .from(collegeFiles)
      .where(eq(collegeFiles.itemId, id));
    for (const file of files) await deleteObject(file.storageKey);
    const [row] = await db
      .delete(collegeItems)
      .where(eq(collegeItems.id, id))
      .returning({ id: collegeItems.id });
    if (!row) throw new UserFacingError("That item was already deleted.");
    return row;
  });
}

export async function attachCollegeFile(input: unknown): Promise<Result<{ id: string }>> {
  return runAction(ATTACH_COLLEGE_FILE_SCHEMA, input, COLLEGE_INVALIDATION, async (data) => {
    if (!(await objectExists(data.storageKey))) {
      throw new UserFacingError("The upload did not finish. Try uploading the file again.");
    }
    const db = getDb();
    const [item] = await db
      .select({ id: collegeItems.id })
      .from(collegeItems)
      .where(eq(collegeItems.id, data.itemId))
      .limit(1);
    if (!item) throw new UserFacingError("That item no longer exists.");
    const [row] = await db.insert(collegeFiles).values(data).returning({ id: collegeFiles.id });
    if (!row) throw new Error("Insert returned no row");
    await db
      .update(collegeItems)
      .set({ updatedAt: new Date() })
      .where(eq(collegeItems.id, data.itemId));
    return row;
  });
}

export async function removeCollegeFile(input: unknown): Promise<Result<{ id: string }>> {
  return runAction(ID_SCHEMA, input, COLLEGE_INVALIDATION, async ({ id }) =>
    getDb().transaction(async (tx) => {
      const [row] = await tx
        .delete(collegeFiles)
        .where(eq(collegeFiles.id, id))
        .returning({ id: collegeFiles.id, storageKey: collegeFiles.storageKey });
      if (!row) throw new UserFacingError("That file was already removed.");
      await deleteObject(row.storageKey);
      return { id: row.id };
    }),
  );
}

/** Signed, short-lived download link. Not a mutation, so nothing is revalidated. */
export async function getCollegeFileDownloadUrl(input: unknown): Promise<Result<{ url: string }>> {
  return runAction(ID_SCHEMA, input, { paths: [], tags: [] }, async ({ id }) => {
    const [file] = await getDb()
      .select({ storageKey: collegeFiles.storageKey, fileName: collegeFiles.fileName })
      .from(collegeFiles)
      .where(eq(collegeFiles.id, id))
      .limit(1);
    if (!file) throw new UserFacingError("That file no longer exists.");
    return { url: await presignGet(file.storageKey, file.fileName) };
  });
}
