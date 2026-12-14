import "server-only";
import { count, desc, eq, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/lib/db";
import { diaryEntries } from "@/lib/db/schema";
import { CACHE_TAGS } from "@/lib/db/queries/tags";

export type DiaryEntryDto = {
  id: string;
  entryDate: string;
  title: string;
  contentMd: string;
  tags: string[];
  isPinned: boolean;
  updatedAt: string;
};

export type DiaryListItemDto = Omit<DiaryEntryDto, "contentMd"> & { excerpt: string };

const EXCERPT_LENGTH = 140;

function excerptOf(markdown: string): string {
  const plain = markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#>*_`~[\]()!-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return plain.length > EXCERPT_LENGTH ? `${plain.slice(0, EXCERPT_LENGTH).trimEnd()}...` : plain;
}

/** Whole list with excerpts; search and tag filtering happen instantly in EntryFeed. */
export async function getDiaryList(): Promise<DiaryListItemDto[]> {
  "use cache";
  cacheTag(CACHE_TAGS.diary);
  cacheLife("hours");
  const rows = await getDb()
    .select()
    .from(diaryEntries)
    .orderBy(
      desc(diaryEntries.isPinned),
      desc(diaryEntries.entryDate),
      desc(diaryEntries.updatedAt),
    );
  return rows.map((row) => ({
    id: row.id,
    entryDate: row.entryDate,
    title: row.title,
    tags: row.tags,
    isPinned: row.isPinned,
    updatedAt: row.updatedAt.toISOString(),
    excerpt: excerptOf(row.contentMd),
  }));
}

export async function getDiaryEntry(id: string): Promise<DiaryEntryDto | null> {
  "use cache";
  cacheTag(CACHE_TAGS.diary);
  cacheLife("hours");
  const [row] = await getDb().select().from(diaryEntries).where(eq(diaryEntries.id, id)).limit(1);
  if (!row) return null;
  return {
    id: row.id,
    entryDate: row.entryDate,
    title: row.title,
    contentMd: row.contentMd,
    tags: row.tags,
    isPinned: row.isPinned,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getDiaryTags(): Promise<string[]> {
  "use cache";
  cacheTag(CACHE_TAGS.diary);
  cacheLife("hours");
  const rows = await getDb()
    .selectDistinct({ tag: sql<string>`unnest(${diaryEntries.tags})` })
    .from(diaryEntries);
  return rows.map((row) => row.tag).sort();
}

export async function getDiaryCount(): Promise<number> {
  "use cache";
  cacheTag(CACHE_TAGS.diary);
  cacheLife("hours");
  const [row] = await getDb().select({ value: count() }).from(diaryEntries);
  return row?.value ?? 0;
}
