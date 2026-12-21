import { describe, expect, it } from "vitest";
import { EXPORTABLE_TABLES } from "@/lib/db/schema";
import { toJsonSafe, toMarkdown } from "@/lib/export-format";

const EXPORTED_AT = new Date("2026-12-08T12:00:00.000Z");

describe("export", () => {
  it("covers every table in the schema", () => {
    expect(Object.keys(EXPORTABLE_TABLES).sort()).toEqual(
      [
        "college_evidence",
        "college_evidence_files",
        "college_files",
        "college_items",
        "diary_entries",
        "media_items",
        "progress_logs",
        "project_assets",
        "projects",
      ].sort(),
    );
  });

  it("renders unknown columns too, so schema changes stay in the export", () => {
    const markdown = toMarkdown(
      {
        diary_entries: [
          {
            id: "1",
            title: "Reflow notes",
            contentMd: "## Ramp\n\nSlower",
            tags: ["lab", "build"],
            brandNewColumn: 42,
          },
        ],
      },
      EXPORTED_AT,
    );
    expect(markdown).toContain("## Diary (1)");
    expect(markdown).toContain("### Reflow notes");
    expect(markdown).toContain("- **tags**: lab, build");
    expect(markdown).toContain("- **brandNewColumn**: 42");
    expect(markdown).toContain("## Ramp");
  });

  it("serialises dates to ISO strings for JSON", () => {
    const json = toJsonSafe({
      progress_logs: [{ id: "1", date: EXPORTED_AT, notes: null, tags: ["a"] }],
    });
    expect(json.progress_logs?.[0]).toEqual({
      id: "1",
      date: "2026-12-08T12:00:00.000Z",
      notes: null,
      tags: ["a"],
    });
  });
});
