import { describe, expect, it } from "vitest";
import {
  ATTACH_COLLEGE_FILE_SCHEMA,
  COLLEGE_ITEM_SCHEMA,
  DIARY_ENTRY_SCHEMA,
  PHOTO_FILTER_SCHEMA,
  PRESIGN_SCHEMA,
  PROGRESS_FILTER_SCHEMA,
  PROGRESS_LOG_SCHEMA,
  PROJECT_SCHEMA,
  REGISTER_MEDIA_SCHEMA,
  parseTagList,
  slugify,
} from "@/lib/validators";

describe("PROGRESS_LOG_SCHEMA", () => {
  it("trims text and defaults optional fields", () => {
    const parsed = PROGRESS_LOG_SCHEMA.parse({
      date: "2026-12-08",
      category: "work",
      title: "  Replaced a contactor  ",
    });
    expect(parsed).toMatchObject({
      title: "Replaced a contactor",
      isMilestone: false,
      notes: "",
      skills: [],
    });
  });

  it("accepts skills in tag form and rejects anything else", () => {
    expect(
      PROGRESS_LOG_SCHEMA.parse({
        date: "2026-12-08",
        category: "learning",
        title: "x",
        skills: ["fault-finding", "Soldering"],
      }).skills,
    ).toEqual(["fault-finding", "soldering"]);
    expect(
      PROGRESS_LOG_SCHEMA.safeParse({
        date: "2026-12-08",
        category: "learning",
        title: "x",
        skills: ["fault finding!"],
      }).success,
    ).toBe(false);
  });

  it("rejects unknown areas and bad dates", () => {
    expect(
      PROGRESS_LOG_SCHEMA.safeParse({ date: "08/12/2026", category: "work", title: "x" }).success,
    ).toBe(false);
    expect(
      PROGRESS_LOG_SCHEMA.safeParse({ date: "2026-12-08", category: "fitness", title: "x" })
        .success,
    ).toBe(false);
  });
});

describe("parseTagList", () => {
  it("splits on commas, hyphenates spaces and drops duplicates", () => {
    expect(parseTagList(" Soldering, fault finding ,, soldering ")).toEqual([
      "soldering",
      "fault-finding",
    ]);
  });
});

describe("COLLEGE_ITEM_SCHEMA", () => {
  const valid = {
    module: " Unit 4 ",
    title: "Assignment 2",
    kind: "assignment",
    itemDate: "2027-01-15",
    status: "submitted",
  };

  it("trims the module and turns an empty grade into null", () => {
    expect(COLLEGE_ITEM_SCHEMA.parse({ ...valid, grade: "  " })).toMatchObject({
      module: "Unit 4",
      grade: null,
      notesMd: "",
    });
    expect(COLLEGE_ITEM_SCHEMA.parse({ ...valid, grade: "Merit" }).grade).toBe("Merit");
  });

  it("requires a module and a known status", () => {
    const missing = COLLEGE_ITEM_SCHEMA.safeParse({ ...valid, module: "" });
    expect(missing.error?.issues[0]?.message).toBe("Add the module or unit.");
    expect(COLLEGE_ITEM_SCHEMA.safeParse({ ...valid, status: "lost" }).success).toBe(false);
  });

  it("only attaches files from the college namespace", () => {
    const file = {
      itemId: "7f9c0a52-6d5c-4c1e-9a41-0b7f3c2d1e00",
      fileName: "brief.pdf",
      fileSizeBytes: 1024,
      mimeType: "application/pdf",
    };
    expect(
      ATTACH_COLLEGE_FILE_SCHEMA.safeParse({
        ...file,
        storageKey: "college/7f9c0a52-6d5c-4c1e-9a41-0b7f3c2d1e00.pdf",
      }).success,
    ).toBe(true);
    expect(
      ATTACH_COLLEGE_FILE_SCHEMA.safeParse({
        ...file,
        storageKey: "projects/7f9c0a52-6d5c-4c1e-9a41-0b7f3c2d1e00.pdf",
      }).success,
    ).toBe(false);
  });
});

describe("filters fall back instead of failing", () => {
  it("defaults bad search params", () => {
    expect(PROGRESS_FILTER_SCHEMA.parse({ range: "10Y", category: ["a", "b"] })).toEqual({
      range: "ALL",
      category: "all",
    });
    expect(PHOTO_FILTER_SCHEMA.parse({ tag: "kitchen", photo: "nope" })).toEqual({
      tag: "all",
      photo: undefined,
    });
  });
});

describe("PRESIGN_SCHEMA", () => {
  it("validates type and size per namespace", () => {
    expect(
      PRESIGN_SCHEMA.safeParse({ namespace: "photos", contentType: "image/jpeg", size: 1000 })
        .success,
    ).toBe(true);
    expect(
      PRESIGN_SCHEMA.safeParse({ namespace: "photos", contentType: "application/zip", size: 1000 })
        .success,
    ).toBe(false);
    const tooBig = PRESIGN_SCHEMA.safeParse({
      namespace: "photos",
      contentType: "image/jpeg",
      size: 999 * 1024 * 1024,
    });
    expect(tooBig.error?.issues[0]?.message).toBe("Files must be under 40 MB.");
  });
});

describe("REGISTER_MEDIA_SCHEMA", () => {
  it("only accepts keys in the photos namespace", () => {
    const base = {
      title: "Bench",
      locationTag: "lab",
      takenAt: "2026-12-08T10:00:00.000Z",
      mediaType: "image",
    };
    expect(
      REGISTER_MEDIA_SCHEMA.safeParse({
        ...base,
        storageKey: "photos/3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e.jpg",
      }).success,
    ).toBe(true);
    expect(
      REGISTER_MEDIA_SCHEMA.safeParse({
        ...base,
        storageKey: "projects/3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e.jpg",
      }).success,
    ).toBe(false);
  });
});

describe("DIARY_ENTRY_SCHEMA", () => {
  it("normalises tags and rejects invalid ones", () => {
    const parsed = DIARY_ENTRY_SCHEMA.parse({
      entryDate: "2026-12-08",
      title: "Notes",
      contentMd: "",
      tags: [" Lab "],
    });
    expect(parsed.tags).toEqual(["lab"]);
    expect(
      DIARY_ENTRY_SCHEMA.safeParse({
        entryDate: "2026-12-08",
        title: "Notes",
        contentMd: "",
        tags: ["no spaces"],
      }).success,
    ).toBe(false);
  });
});

describe("PROJECT_SCHEMA", () => {
  it("turns empty links into null and rejects non-URLs", () => {
    const parsed = PROJECT_SCHEMA.parse({
      title: "Logger",
      status: "idea",
      repoUrl: "",
      liveUrl: "https://xanti.dev",
    });
    expect(parsed.repoUrl).toBeNull();
    expect(parsed.liveUrl).toBe("https://xanti.dev");
    expect(
      PROJECT_SCHEMA.safeParse({ title: "Logger", status: "idea", repoUrl: "javascript:alert(1)" })
        .success,
    ).toBe(false);
  });
});

it("slugifies titles", () => {
  expect(slugify("Reflow Oven: Rev B!")).toBe("reflow-oven-rev-b");
  expect(slugify("Café déjà vu")).toBe("cafe-deja-vu");
});
