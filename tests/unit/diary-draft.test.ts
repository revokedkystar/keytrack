import { describe, expect, it } from "vitest";
import {
  parseDraft,
  parseTagInput,
  serialiseDraft,
  shouldOfferRestore,
} from "@/components/diary/diary-draft";

const SAVED = {
  title: "Notes",
  entryDate: "2026-12-08",
  contentMd: "Saved text",
  tags: ["lab"],
  updatedAt: "2026-12-08T10:00:00.000Z",
};

describe("diary drafts", () => {
  it("round-trips and rejects junk", () => {
    const draft = { ...SAVED, contentMd: "Draft text", savedAt: "2026-12-08T11:00:00.000Z" };
    expect(parseDraft(serialiseDraft(draft))).toEqual({
      title: "Notes",
      entryDate: "2026-12-08",
      contentMd: "Draft text",
      tags: ["lab"],
      savedAt: "2026-12-08T11:00:00.000Z",
    });
    expect(parseDraft("{not json")).toBeNull();
    expect(parseDraft(JSON.stringify({ title: 1 }))).toBeNull();
    expect(parseDraft(null)).toBeNull();
  });

  it("offers restore only for newer, different drafts", () => {
    const newer = { ...SAVED, contentMd: "Draft text", savedAt: "2026-12-08T11:00:00.000Z" };
    expect(shouldOfferRestore(newer, SAVED)).toBe(true);
    expect(shouldOfferRestore({ ...newer, savedAt: "2026-12-08T09:00:00.000Z" }, SAVED)).toBe(
      false,
    );
    expect(shouldOfferRestore({ ...newer, contentMd: "Saved text" }, SAVED)).toBe(false);
  });

  it("parses tag input", () => {
    expect(parseTagInput("Lab, build  fitness,,  Big Idea!")).toEqual([
      "lab",
      "build",
      "fitness",
      "big",
      "idea",
    ]);
  });
});
