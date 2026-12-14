import { describe, expect, it } from "vitest";
import {
  buildStorageKey,
  formatBytes,
  isAllowedUpload,
  isValidStorageKey,
  MAX_UPLOAD_BYTES,
} from "@/lib/storage-keys";

const UUID = "3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e";

describe("buildStorageKey", () => {
  it("namespaces keys and takes the extension from the allow-list", () => {
    expect(buildStorageKey("photos", "image/jpeg", UUID)).toBe(`photos/${UUID}.jpg`);
    expect(buildStorageKey("projects", "application/pdf", UUID)).toBe(`projects/${UUID}.pdf`);
    expect(
      buildStorageKey(
        "college",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        UUID,
      ),
    ).toBe(`college/${UUID}.docx`);
  });

  it("never uses anything the user typed", () => {
    const key = buildStorageKey("photos", "image/png");
    expect(isValidStorageKey(key, "photos")).toBe(true);
    expect(key).not.toContain("..");
  });

  it("rejects types outside the namespace allow-list", () => {
    expect(() => buildStorageKey("photos", "application/pdf", UUID)).toThrow();
    expect(() => buildStorageKey("photos", "text/html", UUID)).toThrow();
    expect(() => buildStorageKey("college", "text/html", UUID)).toThrow();
    expect(() => buildStorageKey("college", "application/octet-stream", UUID)).toThrow();
  });
});

describe("isValidStorageKey", () => {
  it("rejects traversal and foreign prefixes", () => {
    expect(isValidStorageKey(`photos/../${UUID}.jpg`)).toBe(false);
    expect(isValidStorageKey(`secrets/${UUID}.jpg`)).toBe(false);
    expect(isValidStorageKey(`projects/${UUID}.zip`, "photos")).toBe(false);
  });
});

describe("isAllowedUpload", () => {
  it("enforces type and size limits", () => {
    expect(isAllowedUpload("photos", "image/heic", 1024)).toBe(true);
    expect(isAllowedUpload("photos", "image/jpeg", MAX_UPLOAD_BYTES.photos + 1)).toBe(false);
    expect(isAllowedUpload("photos", "image/jpeg", 0)).toBe(false);
    expect(isAllowedUpload("projects", "application/zip", 1024)).toBe(true);
  });
});

it("formats byte sizes", () => {
  expect(formatBytes(512)).toBe("512 B");
  expect(formatBytes(1536)).toBe("1.5 KB");
  expect(formatBytes(3 * 1024 * 1024)).toBe("3.0 MB");
});
