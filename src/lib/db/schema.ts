import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  uniqueIndex,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

/*
 * Tables follow ARCHITECTURE.md section 5. snake_case columns are mapped to camelCase fields here
 * and nowhere else. rate_limits throttles upload requests, and the college_* tables hold the College
 * module (coursework and OneFile evidence); all of them are additions (docs/decisions.md).
 */

export const MEDIA_TYPES = ["image", "video"] as const;
export const PROJECT_STATUSES = ["idea", "in_progress", "completed", "archived"] as const;

export const mediaTypeEnum = pgEnum("media_type", MEDIA_TYPES);
export const projectStatusEnum = pgEnum("project_status", PROJECT_STATUSES);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/**
 * One row per logged piece of work, learning or reflection. Progress is measured in entries, not
 * points, so cumulative_total is the running count of entries (docs/decisions.md).
 */
export const progressLogs = pgTable(
  "progress_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    date: timestamp("date", { withTimezone: true }).notNull().defaultNow(),
    category: varchar("category", { length: 48 }).notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    cumulativeTotal: integer("cumulative_total").notNull().default(0),
    isMilestone: boolean("is_milestone").notNull().default(false),
    notes: text("notes"),
    /** Skills practised or learnt, lower-case and hyphenated like diary tags. */
    skills: text("skills")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    ...timestamps,
  },
  (table) => [
    index("progress_logs_date_idx").on(table.date),
    index("progress_logs_category_idx").on(table.category),
  ],
);

export const mediaItems = pgTable(
  "media_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: varchar("title", { length: 160 }).notNull(),
    caption: text("caption").notNull().default(""),
    storageKey: varchar("storage_key", { length: 255 }).notNull().unique(),
    publicUrl: varchar("public_url", { length: 512 }).notNull(),
    mediaType: mediaTypeEnum("media_type").notNull().default("image"),
    locationTag: varchar("location_tag", { length: 48 }).notNull(),
    width: integer("width"),
    height: integer("height"),
    takenAt: timestamp("taken_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("media_items_taken_at_idx").on(table.takenAt)],
);

export const diaryEntries = pgTable(
  "diary_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    entryDate: date("entry_date", { mode: "string" }).notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    contentMd: text("content_md").notNull().default(""),
    tags: text("tags")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    isPinned: boolean("is_pinned").notNull().default(false),
    ...timestamps,
  },
  (table) => [
    index("diary_entries_entry_date_idx").on(table.entryDate),
    index("diary_entries_tags_idx").using("gin", table.tags),
  ],
);

export const projects = pgTable("projects", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: varchar("slug", { length: 96 }).notNull().unique(),
  title: varchar("title", { length: 160 }).notNull(),
  summary: text("summary").notNull().default(""),
  buildLogMd: text("build_log_md").notNull().default(""),
  status: projectStatusEnum("status").notNull().default("idea"),
  repoUrl: varchar("repo_url", { length: 512 }),
  liveUrl: varchar("live_url", { length: 512 }),
  coverMediaId: uuid("cover_media_id").references(() => mediaItems.id, { onDelete: "set null" }),
  ...timestamps,
});

export const projectAssets = pgTable(
  "project_assets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, { onDelete: "cascade" }),
    fileName: varchar("file_name", { length: 255 }).notNull(),
    fileSizeBytes: bigint("file_size_bytes", { mode: "number" }).notNull(),
    mimeType: varchar("mime_type", { length: 128 }).notNull(),
    storageKey: varchar("storage_key", { length: 255 }).notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("project_assets_project_id_idx").on(table.projectId)],
);

/** College assignments, coursework and notes, grouped by module or unit. */
export const collegeItems = pgTable(
  "college_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    module: varchar("module", { length: 120 }).notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    kind: varchar("kind", { length: 24 }).notNull(),
    /** Due date for work still open, hand-in date once submitted. */
    itemDate: date("item_date", { mode: "string" }).notNull(),
    status: varchar("status", { length: 24 }).notNull(),
    grade: varchar("grade", { length: 32 }),
    notesMd: text("notes_md").notNull().default(""),
    ...timestamps,
  },
  (table) => [
    index("college_items_item_date_idx").on(table.itemDate),
    index("college_items_module_idx").on(table.module),
  ],
);

export const collegeFiles = pgTable(
  "college_files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    itemId: uuid("item_id")
      .notNull()
      .references(() => collegeItems.id, { onDelete: "cascade" }),
    fileName: varchar("file_name", { length: 255 }).notNull(),
    fileSizeBytes: bigint("file_size_bytes", { mode: "number" }).notNull(),
    mimeType: varchar("mime_type", { length: 128 }).notNull(),
    storageKey: varchar("storage_key", { length: 255 }).notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("college_files_item_id_idx").on(table.itemId)],
);

/**
 * Apprenticeship evidence: entries imported from a OneFile export or added by hand, each with
 * photos and documents. external_ref is OneFile's own reference, so re-importing updates rows
 * instead of duplicating them (Postgres treats NULL refs as distinct, so hand-made rows never clash).
 */
export const collegeEvidence = pgTable(
  "college_evidence",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: varchar("title", { length: 160 }).notNull(),
    evidenceDate: date("evidence_date", { mode: "string" }).notNull(),
    module: varchar("module", { length: 120 }),
    source: varchar("source", { length: 16 }).notNull().default("manual"),
    externalRef: varchar("external_ref", { length: 120 }),
    /** Knowledge, skills and behaviours (KSBs) or assessment criteria, as written, e.g. "K3". */
    criteria: text("criteria")
      .array()
      .notNull()
      .default(sql`'{}'::text[]`),
    offTheJobMinutes: integer("off_the_job_minutes"),
    descriptionMd: text("description_md").notNull().default(""),
    ...timestamps,
  },
  (table) => [
    index("college_evidence_date_idx").on(table.evidenceDate),
    uniqueIndex("college_evidence_source_ref_idx").on(table.source, table.externalRef),
  ],
);

export const collegeEvidenceFiles = pgTable(
  "college_evidence_files",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    evidenceId: uuid("evidence_id")
      .notNull()
      .references(() => collegeEvidence.id, { onDelete: "cascade" }),
    fileName: varchar("file_name", { length: 255 }).notNull(),
    fileSizeBytes: bigint("file_size_bytes", { mode: "number" }).notNull(),
    mimeType: varchar("mime_type", { length: 128 }).notNull(),
    storageKey: varchar("storage_key", { length: 255 }).notNull().unique(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("college_evidence_files_evidence_id_idx").on(table.evidenceId)],
);

export const rateLimits = pgTable("rate_limits", {
  key: varchar("key", { length: 160 }).primaryKey(),
  count: integer("count").notNull().default(0),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
});

export type ProgressLogRow = typeof progressLogs.$inferSelect;
export type MediaItemRow = typeof mediaItems.$inferSelect;
export type DiaryEntryRow = typeof diaryEntries.$inferSelect;
export type ProjectRow = typeof projects.$inferSelect;
export type ProjectAssetRow = typeof projectAssets.$inferSelect;
export type CollegeItemRow = typeof collegeItems.$inferSelect;
export type CollegeFileRow = typeof collegeFiles.$inferSelect;
export type CollegeEvidenceRow = typeof collegeEvidence.$inferSelect;

/** Tables exported by /api/export. Adding a table here keeps the export complete. */
export const EXPORTABLE_TABLES = {
  progress_logs: progressLogs,
  media_items: mediaItems,
  diary_entries: diaryEntries,
  projects,
  project_assets: projectAssets,
  college_items: collegeItems,
  college_files: collegeFiles,
  college_evidence: collegeEvidence,
  college_evidence_files: collegeEvidenceFiles,
} as const;
