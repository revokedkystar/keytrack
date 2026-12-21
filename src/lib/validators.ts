import { z } from "zod";
import {
  MAX_UPLOAD_BYTES,
  UPLOAD_NAMESPACES,
  allowedMimeTypes,
  isValidStorageKey,
} from "@/lib/storage-keys";

/* Shared building blocks */

export const ID_SCHEMA = z.object({ id: z.uuid("That item could not be found.") });
export type IdInput = z.infer<typeof ID_SCHEMA>;

const ISO_DATE = z.iso.date("Use a date in the format YYYY-MM-DD.");
const TITLE = z
  .string()
  .trim()
  .min(1, "Add a title.")
  .max(160, "Keep the title under 160 characters.");
const OPTIONAL_URL = z
  // http(s) only: these render as hrefs, so javascript: and data: URLs must never get through.
  .union([
    z.literal(""),
    z.url({ protocol: /^https?$/, error: "Enter a full link, starting with https://." }),
  ])
  .optional()
  .transform((value) => (value ? value : null));
const TAG = z
  .string()
  .trim()
  .toLowerCase()
  .min(1)
  .max(32, "Keep tags under 32 characters.")
  .regex(/^[a-z0-9][a-z0-9-]*$/, "Tags use letters, numbers and hyphens.");

/* Progress */

/** On-the-job tasks, learning takeaways and personal reflection. */
export const PROGRESS_CATEGORIES = ["work", "learning", "reflection"] as const;
export const PROGRESS_CATEGORY_SCHEMA = z.enum(PROGRESS_CATEGORIES);
export type ProgressCategory = z.infer<typeof PROGRESS_CATEGORY_SCHEMA>;

export const CHART_RANGES = ["1M", "3M", "1Y", "ALL"] as const;
export const CHART_RANGE_SCHEMA = z.enum(CHART_RANGES);
export type ChartRange = z.infer<typeof CHART_RANGE_SCHEMA>;

export const PROGRESS_FILTER_SCHEMA = z.object({
  range: CHART_RANGE_SCHEMA.catch("ALL"),
  category: z.union([PROGRESS_CATEGORY_SCHEMA, z.literal("all")]).catch("all"),
});
export type ProgressFilter = z.infer<typeof PROGRESS_FILTER_SCHEMA>;

export const PROGRESS_LOG_SCHEMA = z.object({
  date: ISO_DATE,
  category: PROGRESS_CATEGORY_SCHEMA,
  title: TITLE,
  skills: z.array(TAG).max(12, "Use up to 12 skills.").default([]),
  isMilestone: z.coerce.boolean().default(false),
  notes: z.string().trim().max(4_000, "Keep notes under 4,000 characters.").optional().default(""),
});
export type ProgressLogInput = z.infer<typeof PROGRESS_LOG_SCHEMA>;

export const PROGRESS_LOG_UPDATE_SCHEMA = PROGRESS_LOG_SCHEMA.extend(ID_SCHEMA.shape);
export type ProgressLogUpdateInput = z.infer<typeof PROGRESS_LOG_UPDATE_SCHEMA>;

/* Uploads */

export const PRESIGN_SCHEMA = z
  .object({
    namespace: z.enum(UPLOAD_NAMESPACES),
    contentType: z.string().min(1).max(128),
    size: z.number().int().positive(),
  })
  .superRefine((value, ctx) => {
    if (!(value.contentType in allowedMimeTypes(value.namespace))) {
      ctx.addIssue({
        code: "custom",
        path: ["contentType"],
        message: "This file type is not supported.",
      });
    }
    if (value.size > MAX_UPLOAD_BYTES[value.namespace]) {
      const limitMb = Math.round(MAX_UPLOAD_BYTES[value.namespace] / (1024 * 1024));
      ctx.addIssue({
        code: "custom",
        path: ["size"],
        message: `Files must be under ${limitMb} MB.`,
      });
    }
  });
export type PresignInput = z.infer<typeof PRESIGN_SCHEMA>;

/* Photos */

export const LOCATION_TAGS = ["lab", "workshop", "shop", "desk", "build", "field"] as const;
export const LOCATION_TAG_SCHEMA = z.enum(LOCATION_TAGS);
export type LocationTag = z.infer<typeof LOCATION_TAG_SCHEMA>;

export const PHOTO_FILTER_SCHEMA = z.object({
  tag: z.union([LOCATION_TAG_SCHEMA, z.literal("all")]).catch("all"),
  photo: z.uuid().optional().catch(undefined),
});
export type PhotoFilter = z.infer<typeof PHOTO_FILTER_SCHEMA>;

const MEDIA_DETAILS = z.object({
  title: TITLE,
  caption: z.string().trim().max(1_000, "Keep captions under 1,000 characters.").default(""),
  locationTag: LOCATION_TAG_SCHEMA,
  takenAt: z.iso.datetime({ offset: true }),
});

export const REGISTER_MEDIA_SCHEMA = MEDIA_DETAILS.extend({
  storageKey: z
    .string()
    .refine((key) => isValidStorageKey(key, "photos"), "Upload the file again."),
  mediaType: z.enum(["image", "video"]),
  width: z.number().int().positive().max(20_000).optional(),
  height: z.number().int().positive().max(20_000).optional(),
});
export type RegisterMediaInput = z.infer<typeof REGISTER_MEDIA_SCHEMA>;

export const UPDATE_MEDIA_SCHEMA = MEDIA_DETAILS.extend(ID_SCHEMA.shape);
export type UpdateMediaInput = z.infer<typeof UPDATE_MEDIA_SCHEMA>;

/* Diary */

export const DIARY_ENTRY_SCHEMA = z.object({
  entryDate: ISO_DATE,
  title: TITLE,
  contentMd: z.string().max(100_000, "This entry is too long. Split it into two entries."),
  tags: z.array(TAG).max(12, "Use up to 12 tags.").default([]),
  isPinned: z.boolean().default(false),
});
export type DiaryEntryInput = z.infer<typeof DIARY_ENTRY_SCHEMA>;

export const DIARY_ENTRY_UPDATE_SCHEMA = DIARY_ENTRY_SCHEMA.extend(ID_SCHEMA.shape);
export type DiaryEntryUpdateInput = z.infer<typeof DIARY_ENTRY_UPDATE_SCHEMA>;

/* Projects */

export const PROJECT_STATUS_SCHEMA = z.enum(["idea", "in_progress", "completed", "archived"]);
export type ProjectStatus = z.infer<typeof PROJECT_STATUS_SCHEMA>;

export const PROJECT_FILTER_SCHEMA = z.object({
  status: z.union([PROJECT_STATUS_SCHEMA, z.literal("all")]).catch("all"),
});
export type ProjectFilter = z.infer<typeof PROJECT_FILTER_SCHEMA>;

export const PROJECT_SCHEMA = z.object({
  title: TITLE,
  summary: z.string().trim().max(2_000, "Keep the summary under 2,000 characters.").default(""),
  buildLogMd: z.string().max(100_000, "The build log is too long.").default(""),
  status: PROJECT_STATUS_SCHEMA,
  repoUrl: OPTIONAL_URL,
  liveUrl: OPTIONAL_URL,
});
export type ProjectInput = z.infer<typeof PROJECT_SCHEMA>;

export const PROJECT_UPDATE_SCHEMA = PROJECT_SCHEMA.extend(ID_SCHEMA.shape);
export type ProjectUpdateInput = z.infer<typeof PROJECT_UPDATE_SCHEMA>;

export const ATTACH_ASSET_SCHEMA = z.object({
  projectId: z.uuid(),
  storageKey: z
    .string()
    .refine((key) => isValidStorageKey(key, "projects"), "Upload the file again."),
  fileName: z.string().trim().min(1).max(255),
  fileSizeBytes: z.number().int().positive().max(MAX_UPLOAD_BYTES.projects),
  mimeType: z.string().min(1).max(128),
});
export type AttachAssetInput = z.infer<typeof ATTACH_ASSET_SCHEMA>;

export const SET_COVER_SCHEMA = z.object({
  projectId: z.uuid(),
  mediaId: z.uuid().nullable(),
});
export type SetCoverInput = z.infer<typeof SET_COVER_SCHEMA>;

/* College */

export const COLLEGE_KINDS = ["assignment", "coursework", "notes"] as const;
export const COLLEGE_KIND_SCHEMA = z.enum(COLLEGE_KINDS);
export type CollegeKind = z.infer<typeof COLLEGE_KIND_SCHEMA>;

export const COLLEGE_STATUSES = ["not_started", "in_progress", "submitted", "graded"] as const;
export const COLLEGE_STATUS_SCHEMA = z.enum(COLLEGE_STATUSES);
export type CollegeStatus = z.infer<typeof COLLEGE_STATUS_SCHEMA>;

export const COLLEGE_FILTER_SCHEMA = z.object({
  status: z.union([COLLEGE_STATUS_SCHEMA, z.literal("all")]).catch("all"),
});
export type CollegeFilter = z.infer<typeof COLLEGE_FILTER_SCHEMA>;

export const COLLEGE_ITEM_SCHEMA = z.object({
  module: z
    .string()
    .trim()
    .min(1, "Add the module or unit.")
    .max(120, "Keep the module name under 120 characters."),
  title: TITLE,
  kind: COLLEGE_KIND_SCHEMA,
  itemDate: ISO_DATE,
  status: COLLEGE_STATUS_SCHEMA,
  grade: z
    .string()
    .trim()
    .max(32, "Keep the grade under 32 characters.")
    .optional()
    .transform((value) => (value ? value : null)),
  notesMd: z.string().max(100_000, "These notes are too long.").default(""),
});
export type CollegeItemInput = z.infer<typeof COLLEGE_ITEM_SCHEMA>;

export const COLLEGE_ITEM_UPDATE_SCHEMA = COLLEGE_ITEM_SCHEMA.extend(ID_SCHEMA.shape);
export type CollegeItemUpdateInput = z.infer<typeof COLLEGE_ITEM_UPDATE_SCHEMA>;

export const ATTACH_COLLEGE_FILE_SCHEMA = z.object({
  itemId: z.uuid(),
  storageKey: z
    .string()
    .refine((key) => isValidStorageKey(key, "college"), "Upload the file again."),
  fileName: z.string().trim().min(1).max(255),
  fileSizeBytes: z.number().int().positive().max(MAX_UPLOAD_BYTES.college),
  mimeType: z.string().min(1).max(128),
});
export type AttachCollegeFileInput = z.infer<typeof ATTACH_COLLEGE_FILE_SCHEMA>;

/* Evidence (OneFile) */

export const EVIDENCE_SOURCES = ["manual", "onefile"] as const;
export type EvidenceSource = (typeof EVIDENCE_SOURCES)[number];

/** Rows per import request, so a large export stays under the Server Action body limit. */
export const EVIDENCE_IMPORT_BATCH_SIZE = 100;

function optionalText(max: number, message: string) {
  return z
    .string()
    .trim()
    .max(max, message)
    .nullish()
    .transform((value) => (value ? value : null));
}

export const EVIDENCE_SCHEMA = z.object({
  title: TITLE,
  evidenceDate: ISO_DATE,
  module: optionalText(120, "Keep the module name under 120 characters."),
  externalRef: optionalText(120, "Keep the reference under 120 characters."),
  criteria: z
    .array(z.string().trim().min(1).max(40, "Keep each criterion under 40 characters."))
    .max(30, "Use up to 30 criteria.")
    .default([]),
  offTheJobMinutes: z
    .number()
    .int()
    .min(0, "Time cannot be negative.")
    .max(100_000, "That time is too long.")
    .nullish()
    .transform((value) => value ?? null),
  descriptionMd: z.string().max(100_000, "This description is too long.").default(""),
});
export type EvidenceInput = z.infer<typeof EVIDENCE_SCHEMA>;

export const EVIDENCE_UPDATE_SCHEMA = EVIDENCE_SCHEMA.extend(ID_SCHEMA.shape);
export type EvidenceUpdateInput = z.infer<typeof EVIDENCE_UPDATE_SCHEMA>;

export const EVIDENCE_IMPORT_SCHEMA = z.object({
  rows: z
    .array(EVIDENCE_SCHEMA)
    .min(1, "There is nothing to import.")
    .max(EVIDENCE_IMPORT_BATCH_SIZE, "Import at most 100 rows at a time."),
});
export type EvidenceImportInput = z.infer<typeof EVIDENCE_IMPORT_SCHEMA>;

export const ATTACH_EVIDENCE_FILE_SCHEMA = z.object({
  evidenceId: z.uuid(),
  storageKey: z
    .string()
    .refine((key) => isValidStorageKey(key, "college"), "Upload the file again."),
  fileName: z.string().trim().min(1).max(255),
  fileSizeBytes: z.number().int().positive().max(MAX_UPLOAD_BYTES.college),
  mimeType: z.string().min(1).max(128),
});
export type AttachEvidenceFileInput = z.infer<typeof ATTACH_EVIDENCE_FILE_SCHEMA>;

/* Search */

export const SEARCH_SCHEMA = z.object({ q: z.string().trim().min(2).max(100) });
export type SearchInput = z.infer<typeof SEARCH_SCHEMA>;

export const THEME_SCHEMA = z.enum(["system", "light", "dark"]);

/* Helpers */

/** "Soldering, fault finding" becomes ["soldering", "fault-finding"]; duplicates are dropped. */
export function parseTagList(value: string): string[] {
  const tags = value
    .split(",")
    .map((part) => part.trim().toLowerCase().replace(/\s+/g, "-"))
    .filter(Boolean);
  return [...new Set(tags)];
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}
