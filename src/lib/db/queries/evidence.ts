import "server-only";
import { asc, count, desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/lib/db";
import { collegeEvidence, collegeEvidenceFiles } from "@/lib/db/schema";
import { CACHE_TAGS } from "@/lib/db/queries/tags";
import type { EvidenceSource } from "@/lib/validators";

export type EvidenceSummaryDto = {
  id: string;
  title: string;
  evidenceDate: string;
  module: string | null;
  source: EvidenceSource;
  externalRef: string | null;
  criteria: string[];
  offTheJobMinutes: number | null;
  fileCount: number;
};

export type EvidenceFileDto = {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  storageKey: string;
  createdAt: string;
};

export type EvidenceDetailDto = EvidenceSummaryDto & {
  descriptionMd: string;
  createdAt: string;
  updatedAt: string;
  files: EvidenceFileDto[];
};

export type EvidenceOverview = { total: number; totalMinutes: number; criteriaCount: number };

function toSummary(
  row: typeof collegeEvidence.$inferSelect,
  fileCount: number,
): EvidenceSummaryDto {
  return {
    id: row.id,
    title: row.title,
    evidenceDate: row.evidenceDate,
    module: row.module,
    source: row.source as EvidenceSource,
    externalRef: row.externalRef,
    criteria: row.criteria,
    offTheJobMinutes: row.offTheJobMinutes,
    fileCount,
  };
}

/** Newest first. Shares the college tag, so every College write refreshes it. */
export async function getEvidenceList(): Promise<EvidenceSummaryDto[]> {
  "use cache";
  cacheTag(CACHE_TAGS.college);
  cacheLife("hours");
  const rows = await getDb()
    .select({ evidence: collegeEvidence, fileCount: count(collegeEvidenceFiles.id) })
    .from(collegeEvidence)
    .leftJoin(collegeEvidenceFiles, eq(collegeEvidenceFiles.evidenceId, collegeEvidence.id))
    .groupBy(collegeEvidence.id)
    .orderBy(desc(collegeEvidence.evidenceDate), asc(collegeEvidence.title));
  return rows.map(({ evidence, fileCount }) => toSummary(evidence, fileCount));
}

export async function getEvidenceOverview(): Promise<EvidenceOverview> {
  const list = await getEvidenceList();
  const criteria = new Set(list.flatMap((item) => item.criteria.map((c) => c.toLowerCase())));
  return {
    total: list.length,
    totalMinutes: list.reduce((sum, item) => sum + (item.offTheJobMinutes ?? 0), 0),
    criteriaCount: criteria.size,
  };
}

export async function getEvidence(id: string): Promise<EvidenceDetailDto | null> {
  "use cache";
  cacheTag(CACHE_TAGS.college);
  cacheLife("hours");
  const db = getDb();
  const [evidence] = await db
    .select()
    .from(collegeEvidence)
    .where(eq(collegeEvidence.id, id))
    .limit(1);
  if (!evidence) return null;
  const files = await db
    .select()
    .from(collegeEvidenceFiles)
    .where(eq(collegeEvidenceFiles.evidenceId, id))
    .orderBy(asc(collegeEvidenceFiles.createdAt), asc(collegeEvidenceFiles.fileName));
  return {
    ...toSummary(evidence, files.length),
    descriptionMd: evidence.descriptionMd,
    createdAt: evidence.createdAt.toISOString(),
    updatedAt: evidence.updatedAt.toISOString(),
    files: files.map((file) => ({
      id: file.id,
      fileName: file.fileName,
      fileSizeBytes: file.fileSizeBytes,
      mimeType: file.mimeType,
      storageKey: file.storageKey,
      createdAt: file.createdAt.toISOString(),
    })),
  };
}
