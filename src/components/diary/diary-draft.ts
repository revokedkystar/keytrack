/*
 * Local draft storage for the diary editor. Drafts are written on every change, so nothing is lost
 * if the tab closes before the server save. Pure functions so autosave and restore can be tested.
 */

export type DiaryDraft = {
  title: string;
  entryDate: string;
  contentMd: string;
  tags: string[];
  savedAt: string;
};

const PREFIX = "kt-diary-draft:";

export function draftKey(entryId: string): string {
  return `${PREFIX}${entryId}`;
}

export function serialiseDraft(draft: DiaryDraft): string {
  return JSON.stringify(draft);
}

export function parseDraft(raw: string | null): DiaryDraft | null {
  if (!raw) return null;
  try {
    const value: unknown = JSON.parse(raw);
    if (
      typeof value === "object" &&
      value !== null &&
      "title" in value &&
      "contentMd" in value &&
      "entryDate" in value &&
      "tags" in value &&
      "savedAt" in value &&
      typeof value.title === "string" &&
      typeof value.contentMd === "string" &&
      typeof value.entryDate === "string" &&
      typeof value.savedAt === "string" &&
      Array.isArray(value.tags) &&
      value.tags.every((tag: unknown) => typeof tag === "string")
    ) {
      return {
        title: value.title,
        contentMd: value.contentMd,
        entryDate: value.entryDate,
        tags: value.tags,
        savedAt: value.savedAt,
      };
    }
    return null;
  } catch {
    return null;
  }
}

type Comparable = Pick<DiaryDraft, "title" | "entryDate" | "contentMd" | "tags">;

export function isSameContent(a: Comparable, b: Comparable): boolean {
  return (
    a.title === b.title &&
    a.entryDate === b.entryDate &&
    a.contentMd === b.contentMd &&
    a.tags.length === b.tags.length &&
    a.tags.every((tag, index) => tag === b.tags[index])
  );
}

/** A draft is worth restoring only if it is newer than the saved entry and actually differs. */
export function shouldOfferRestore(
  draft: DiaryDraft | null,
  saved: Comparable & { updatedAt: string },
): boolean {
  if (!draft) return false;
  return (
    new Date(draft.savedAt).getTime() > new Date(saved.updatedAt).getTime() &&
    !isSameContent(draft, saved)
  );
}

export function parseTagInput(value: string): string[] {
  return value
    .split(/[,\s]+/)
    .map((tag) =>
      tag
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, ""),
    )
    .filter((tag) => tag.length > 0 && tag.length <= 32);
}
