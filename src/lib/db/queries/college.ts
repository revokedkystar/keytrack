import "server-only";
import { asc, count, desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/lib/db";
import { collegeFiles, collegeItems } from "@/lib/db/schema";
import { CACHE_TAGS } from "@/lib/db/queries/tags";
import type { CollegeFilter, CollegeKind, CollegeStatus } from "@/lib/validators";

export type CollegeItemSummaryDto = {
  id: string;
  module: string;
  title: string;
  kind: CollegeKind;
  itemDate: string;
  status: CollegeStatus;
  grade: string | null;
  fileCount: number;
};

export type CollegeFileDto = {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  createdAt: string;
};

export type CollegeItemDetailDto = CollegeItemSummaryDto & {
  notesMd: string;
  createdAt: string;
  updatedAt: string;
  files: CollegeFileDto[];
};

export type CollegeOverview = {
  total: number;
  open: number;
  /** The earliest due item that is not yet submitted. */
  nextDue: { title: string; itemDate: string } | null;
};

function toSummary(
  row: typeof collegeItems.$inferSelect,
  fileCount: number,
): CollegeItemSummaryDto {
  return {
    id: row.id,
    module: row.module,
    title: row.title,
    kind: row.kind as CollegeKind,
    itemDate: row.itemDate,
    status: row.status as CollegeStatus,
    grade: row.grade,
    fileCount,
  };
}

async function getAllCollegeItems(): Promise<CollegeItemSummaryDto[]> {
  "use cache";
  cacheTag(CACHE_TAGS.college);
  cacheLife("hours");
  const rows = await getDb()
    .select({ item: collegeItems, fileCount: count(collegeFiles.id) })
    .from(collegeItems)
    .leftJoin(collegeFiles, eq(collegeFiles.itemId, collegeItems.id))
    .groupBy(collegeItems.id)
    .orderBy(desc(collegeItems.itemDate), asc(collegeItems.title));
  return rows.map(({ item, fileCount }) => toSummary(item, fileCount));
}

export async function getCollegeItems(
  status: CollegeFilter["status"],
): Promise<CollegeItemSummaryDto[]> {
  const items = await getAllCollegeItems();
  return status === "all" ? items : items.filter((item) => item.status === status);
}

/** Module names already used, offered as suggestions so spelling stays consistent. */
export async function getCollegeModules(): Promise<string[]> {
  const items = await getAllCollegeItems();
  return [...new Set(items.map((item) => item.module))].sort((a, b) => a.localeCompare(b));
}

export async function getCollegeOverview(): Promise<CollegeOverview> {
  const items = await getAllCollegeItems();
  const openItems = items.filter(
    (item) => item.status === "not_started" || item.status === "in_progress",
  );
  const next = [...openItems].sort((a, b) => a.itemDate.localeCompare(b.itemDate))[0];
  return {
    total: items.length,
    open: openItems.length,
    nextDue: next ? { title: next.title, itemDate: next.itemDate } : null,
  };
}

export async function getCollegeItem(id: string): Promise<CollegeItemDetailDto | null> {
  "use cache";
  cacheTag(CACHE_TAGS.college);
  cacheLife("hours");
  const db = getDb();
  const [item] = await db.select().from(collegeItems).where(eq(collegeItems.id, id)).limit(1);
  if (!item) return null;
  const files = await db
    .select()
    .from(collegeFiles)
    .where(eq(collegeFiles.itemId, id))
    .orderBy(asc(collegeFiles.fileName));
  return {
    ...toSummary(item, files.length),
    notesMd: item.notesMd,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
    files: files.map((file) => ({
      id: file.id,
      fileName: file.fileName,
      fileSizeBytes: file.fileSizeBytes,
      mimeType: file.mimeType,
      createdAt: file.createdAt.toISOString(),
    })),
  };
}
