import "server-only";
import { desc, ilike, or } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  collegeEvidence,
  collegeItems,
  diaryEntries,
  mediaItems,
  progressLogs,
  projects,
} from "@/lib/db/schema";
import { CATEGORY_LABELS } from "@/lib/format";

export type SearchResultKind = "progress" | "college" | "evidence" | "photo" | "diary" | "project";

export type SearchResult = {
  kind: SearchResultKind;
  id: string;
  title: string;
  detail: string;
  href: string;
};

const PER_KIND = 5;

function pattern(query: string): string {
  return `%${query.replace(/[\\%_]/g, (match) => `\\${match}`)}%`;
}

/** Plain ILIKE search across modules. */
export async function searchEverything(query: string): Promise<SearchResult[]> {
  const db = getDb();
  const like = pattern(query);

  const [logs, collegeRows, evidenceRows, photos, entries, projectRows] = await Promise.all([
    db
      .select({ id: progressLogs.id, title: progressLogs.title, category: progressLogs.category })
      .from(progressLogs)
      .where(or(ilike(progressLogs.title, like), ilike(progressLogs.notes, like)))
      .orderBy(desc(progressLogs.date))
      .limit(PER_KIND),
    db
      .select({ id: collegeItems.id, title: collegeItems.title, module: collegeItems.module })
      .from(collegeItems)
      .where(
        or(
          ilike(collegeItems.title, like),
          ilike(collegeItems.module, like),
          ilike(collegeItems.notesMd, like),
        ),
      )
      .orderBy(desc(collegeItems.itemDate))
      .limit(PER_KIND),
    db
      .select({
        id: collegeEvidence.id,
        title: collegeEvidence.title,
        ref: collegeEvidence.externalRef,
      })
      .from(collegeEvidence)
      .where(
        or(
          ilike(collegeEvidence.title, like),
          ilike(collegeEvidence.externalRef, like),
          ilike(collegeEvidence.descriptionMd, like),
        ),
      )
      .orderBy(desc(collegeEvidence.evidenceDate))
      .limit(PER_KIND),
    db
      .select({ id: mediaItems.id, title: mediaItems.title, tag: mediaItems.locationTag })
      .from(mediaItems)
      .where(or(ilike(mediaItems.title, like), ilike(mediaItems.caption, like)))
      .orderBy(desc(mediaItems.takenAt))
      .limit(PER_KIND),
    db
      .select({ id: diaryEntries.id, title: diaryEntries.title, date: diaryEntries.entryDate })
      .from(diaryEntries)
      .where(or(ilike(diaryEntries.title, like), ilike(diaryEntries.contentMd, like)))
      .orderBy(desc(diaryEntries.entryDate))
      .limit(PER_KIND),
    db
      .select({
        slug: projects.slug,
        id: projects.id,
        title: projects.title,
        status: projects.status,
      })
      .from(projects)
      .where(or(ilike(projects.title, like), ilike(projects.summary, like)))
      .orderBy(desc(projects.updatedAt))
      .limit(PER_KIND),
  ]);

  return [
    ...logs.map((log) => ({
      kind: "progress" as const,
      id: log.id,
      title: log.title,
      detail: CATEGORY_LABELS[log.category] ?? log.category,
      href: `/progress?category=${log.category}`,
    })),
    ...collegeRows.map((item) => ({
      kind: "college" as const,
      id: item.id,
      title: item.title,
      detail: item.module,
      href: `/college/${item.id}`,
    })),
    ...evidenceRows.map((item) => ({
      kind: "evidence" as const,
      id: item.id,
      title: item.title,
      detail: item.ref ? `Evidence, ref ${item.ref}` : "Evidence",
      href: `/college/evidence/${item.id}`,
    })),
    ...photos.map((photo) => ({
      kind: "photo" as const,
      id: photo.id,
      title: photo.title,
      detail: photo.tag,
      href: `/photos?photo=${photo.id}`,
    })),
    ...entries.map((entry) => ({
      kind: "diary" as const,
      id: entry.id,
      title: entry.title,
      detail: entry.date,
      href: `/diary/${entry.id}`,
    })),
    ...projectRows.map((project) => ({
      kind: "project" as const,
      id: project.id,
      title: project.title,
      detail: project.status.replace("_", " "),
      href: `/projects/${project.slug}`,
    })),
  ];
}
