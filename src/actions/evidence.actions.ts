"use server";

import { and, eq, ne, sql } from "drizzle-orm";
import { runAction, type Invalidation } from "@/lib/action";
import { getDb, type Transaction } from "@/lib/db";
import { collegeEvidence, collegeEvidenceFiles } from "@/lib/db/schema";
import { CACHE_TAGS } from "@/lib/db/queries/tags";
import { UserFacingError, type Result } from "@/lib/result";
import { deleteObject, objectExists, presignGet } from "@/lib/storage";
import {
  ATTACH_EVIDENCE_FILE_SCHEMA,
  EVIDENCE_IMPORT_SCHEMA,
  EVIDENCE_SCHEMA,
  EVIDENCE_UPDATE_SCHEMA,
  ID_SCHEMA,
  type EvidenceInput,
} from "@/lib/validators";

const EVIDENCE_INVALIDATION: Invalidation = {
  paths: ["/", "/college", "/college/evidence", "/college/evidence/[id]"],
  tags: [CACHE_TAGS.college],
};

export type EvidenceImportSummary = { created: number; updated: number; skipped: number };

/** A reference typed by hand must not collide with another entry's, or the unique index fails. */
async function assertRefIsFree(externalRef: string | null, exceptId?: string): Promise<void> {
  if (!externalRef) return;
  const [clash] = await getDb()
    .select({ id: collegeEvidence.id })
    .from(collegeEvidence)
    .where(
      and(
        eq(collegeEvidence.source, "manual"),
        eq(collegeEvidence.externalRef, externalRef),
        exceptId ? ne(collegeEvidence.id, exceptId) : undefined,
      ),
    )
    .limit(1);
  if (clash) throw new UserFacingError("Another evidence entry already uses this reference.");
}

export async function createEvidence(input: unknown): Promise<Result<{ id: string }>> {
  return runAction(EVIDENCE_SCHEMA, input, EVIDENCE_INVALIDATION, async (data) => {
    await assertRefIsFree(data.externalRef);
    const [row] = await getDb()
      .insert(collegeEvidence)
      .values({ ...data, source: "manual" })
      .returning({ id: collegeEvidence.id });
    if (!row) throw new Error("Insert returned no row");
    return row;
  });
}

export async function updateEvidence(input: unknown): Promise<Result<{ id: string }>> {
  return runAction(
    EVIDENCE_UPDATE_SCHEMA,
    input,
    EVIDENCE_INVALIDATION,
    async ({ id, ...data }) => {
      const db = getDb();
      const [existing] = await db
        .select({ source: collegeEvidence.source })
        .from(collegeEvidence)
        .where(eq(collegeEvidence.id, id))
        .limit(1);
      if (!existing) throw new UserFacingError("That entry no longer exists. Refresh the page.");
      // An imported entry keeps OneFile's reference, so the next import still finds it.
      const { externalRef, ...rest } = data;
      if (existing.source === "manual") await assertRefIsFree(externalRef, id);
      const [row] = await db
        .update(collegeEvidence)
        .set(existing.source === "manual" ? data : rest)
        .where(eq(collegeEvidence.id, id))
        .returning({ id: collegeEvidence.id });
      if (!row) throw new UserFacingError("That entry no longer exists. Refresh the page.");
      return row;
    },
  );
}

/** Deletes file objects first so a storage failure leaves the entry intact and retryable. */
export async function deleteEvidence(input: unknown): Promise<Result<{ id: string }>> {
  return runAction(ID_SCHEMA, input, EVIDENCE_INVALIDATION, async ({ id }) => {
    const db = getDb();
    const files = await db
      .select({ storageKey: collegeEvidenceFiles.storageKey })
      .from(collegeEvidenceFiles)
      .where(eq(collegeEvidenceFiles.evidenceId, id));
    for (const file of files) await deleteObject(file.storageKey);
    const [row] = await db
      .delete(collegeEvidence)
      .where(eq(collegeEvidence.id, id))
      .returning({ id: collegeEvidence.id });
    if (!row) throw new UserFacingError("That entry was already deleted.");
    return row;
  });
}

async function importRow(
  tx: Transaction,
  data: EvidenceInput,
): Promise<keyof EvidenceImportSummary> {
  if (data.externalRef) {
    // xmax is 0 only for a freshly inserted row, which tells a new entry from an update.
    const [row] = await tx
      .insert(collegeEvidence)
      .values({ ...data, source: "onefile" })
      .onConflictDoUpdate({
        target: [collegeEvidence.source, collegeEvidence.externalRef],
        set: {
          title: data.title,
          evidenceDate: data.evidenceDate,
          module: sql`coalesce(excluded.module, ${collegeEvidence.module})`,
          criteria: data.criteria,
          offTheJobMinutes: data.offTheJobMinutes,
          descriptionMd: data.descriptionMd,
          updatedAt: new Date(),
        },
      })
      .returning({ isNew: sql<boolean>`xmax = 0` });
    return row?.isNew ? "created" : "updated";
  }
  // Without a reference, the same title on the same day counts as already imported.
  const [existing] = await tx
    .select({ id: collegeEvidence.id })
    .from(collegeEvidence)
    .where(
      and(
        eq(collegeEvidence.source, "onefile"),
        eq(collegeEvidence.title, data.title),
        eq(collegeEvidence.evidenceDate, data.evidenceDate),
      ),
    )
    .limit(1);
  if (existing) return "skipped";
  await tx.insert(collegeEvidence).values({ ...data, source: "onefile" });
  return "created";
}

/** One batch of rows from a OneFile export. Re-importing updates entries instead of duplicating them. */
export async function importEvidence(input: unknown): Promise<Result<EvidenceImportSummary>> {
  return runAction(EVIDENCE_IMPORT_SCHEMA, input, EVIDENCE_INVALIDATION, async ({ rows }) =>
    getDb().transaction(async (tx) => {
      const summary: EvidenceImportSummary = { created: 0, updated: 0, skipped: 0 };
      for (const row of rows) summary[await importRow(tx, row)] += 1;
      return summary;
    }),
  );
}

export async function attachEvidenceFile(input: unknown): Promise<Result<{ id: string }>> {
  return runAction(ATTACH_EVIDENCE_FILE_SCHEMA, input, EVIDENCE_INVALIDATION, async (data) => {
    if (!(await objectExists(data.storageKey))) {
      throw new UserFacingError("The upload did not finish. Try uploading the file again.");
    }
    const db = getDb();
    const [evidence] = await db
      .select({ id: collegeEvidence.id })
      .from(collegeEvidence)
      .where(eq(collegeEvidence.id, data.evidenceId))
      .limit(1);
    if (!evidence) throw new UserFacingError("That entry no longer exists.");
    const [row] = await db
      .insert(collegeEvidenceFiles)
      .values(data)
      .returning({ id: collegeEvidenceFiles.id });
    if (!row) throw new Error("Insert returned no row");
    await db
      .update(collegeEvidence)
      .set({ updatedAt: new Date() })
      .where(eq(collegeEvidence.id, data.evidenceId));
    return row;
  });
}

export async function removeEvidenceFile(input: unknown): Promise<Result<{ id: string }>> {
  return runAction(ID_SCHEMA, input, EVIDENCE_INVALIDATION, async ({ id }) =>
    getDb().transaction(async (tx) => {
      const [row] = await tx
        .delete(collegeEvidenceFiles)
        .where(eq(collegeEvidenceFiles.id, id))
        .returning({ id: collegeEvidenceFiles.id, storageKey: collegeEvidenceFiles.storageKey });
      if (!row) throw new UserFacingError("That file was already removed.");
      await deleteObject(row.storageKey);
      return { id: row.id };
    }),
  );
}

/** Signed, short-lived download link. Not a mutation, so nothing is revalidated. */
export async function getEvidenceFileDownloadUrl(input: unknown): Promise<Result<{ url: string }>> {
  return runAction(ID_SCHEMA, input, { paths: [], tags: [] }, async ({ id }) => {
    const [file] = await getDb()
      .select({
        storageKey: collegeEvidenceFiles.storageKey,
        fileName: collegeEvidenceFiles.fileName,
      })
      .from(collegeEvidenceFiles)
      .where(eq(collegeEvidenceFiles.id, id))
      .limit(1);
    if (!file) throw new UserFacingError("That file no longer exists.");
    return { url: await presignGet(file.storageKey, file.fileName) };
  });
}
