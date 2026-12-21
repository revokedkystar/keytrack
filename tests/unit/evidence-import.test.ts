import { describe, expect, it } from "vitest";
import {
  buildEvidenceRows,
  guessColumnMapping,
  minutesToHoursText,
  parseCriteriaList,
  parseCsv,
  parseDurationMinutes,
  parseFlexibleDate,
} from "@/lib/evidence-import";
import { EVIDENCE_IMPORT_SCHEMA, EVIDENCE_SCHEMA } from "@/lib/validators";

describe("parseCsv", () => {
  it("reads quoted fields, doubled quotes and line breaks inside quotes", () => {
    const table = parseCsv(
      '\uFEFFTitle,Description\r\n"Fault finding, panel 3","Line one\nSaid ""done"""\r\nWiring,\r\n\r\n',
    );
    expect(table.headers).toEqual(["Title", "Description"]);
    expect(table.rows).toEqual([
      ["Fault finding, panel 3", 'Line one\nSaid "done"'],
      ["Wiring", ""],
    ]);
  });

  it("detects semicolon and tab delimiters", () => {
    expect(parseCsv("Title;Date\nA;01/02/2026").rows).toEqual([["A", "01/02/2026"]]);
    expect(parseCsv("Title\tDate\nA\t01/02/2026").rows).toEqual([["A", "01/02/2026"]]);
  });

  it("pads short rows to the header width", () => {
    expect(parseCsv("A,B,C\n1").rows).toEqual([["1", "", ""]]);
  });
});

describe("guessColumnMapping", () => {
  it("matches common OneFile style headers", () => {
    const mapping = guessColumnMapping([
      "Evidence Ref",
      "Evidence Title",
      "Date Created",
      "Activity Date",
      "Unit",
      "Mapped KSBs",
      "Off The Job Hours",
      "Description",
    ]);
    expect(mapping).toEqual({
      externalRef: 0,
      title: 1,
      evidenceDate: 3,
      module: 4,
      criteria: 5,
      hours: 6,
      descriptionMd: 7,
    });
  });

  it("leaves fields unmatched when nothing fits", () => {
    expect(guessColumnMapping(["Foo", "Bar"])).toEqual({});
  });
});

describe("parseFlexibleDate", () => {
  it("reads ISO, UK day-first and written dates", () => {
    expect(parseFlexibleDate("2026-03-12")).toBe("2026-03-12");
    expect(parseFlexibleDate("2026-03-12T09:30:00Z")).toBe("2026-03-12");
    expect(parseFlexibleDate("12/03/2026")).toBe("2026-03-12");
    expect(parseFlexibleDate("12/03/2026 14:30")).toBe("2026-03-12");
    expect(parseFlexibleDate("1.3.26")).toBe("2026-03-01");
    expect(parseFlexibleDate("12 March 2026")).toBe("2026-03-12");
    expect(parseFlexibleDate("Thu 12th Mar 2026")).toBe("2026-03-12");
    expect(parseFlexibleDate("March 12, 2026")).toBe("2026-03-12");
  });

  it("rejects impossible or unreadable dates", () => {
    expect(parseFlexibleDate("31/02/2026")).toBeNull();
    expect(parseFlexibleDate("next week")).toBeNull();
    expect(parseFlexibleDate("")).toBeNull();
  });
});

describe("parseDurationMinutes", () => {
  it("treats bare numbers as hours", () => {
    expect(parseDurationMinutes("1.5")).toBe(90);
    expect(parseDurationMinutes("1,5")).toBe(90);
    expect(parseDurationMinutes("2")).toBe(120);
  });

  it("reads clock and written durations", () => {
    expect(parseDurationMinutes("1:30")).toBe(90);
    expect(parseDurationMinutes("01:30:00")).toBe(90);
    expect(parseDurationMinutes("1h 30m")).toBe(90);
    expect(parseDurationMinutes("2 hours")).toBe(120);
    expect(parseDurationMinutes("45 mins")).toBe(45);
  });

  it("returns null when blank or unreadable", () => {
    expect(parseDurationMinutes("")).toBeNull();
    expect(parseDurationMinutes("about an hour")).toBeNull();
  });

  it("round-trips through the edit form", () => {
    expect(minutesToHoursText(90)).toBe("1.5");
    expect(minutesToHoursText(null)).toBe("");
  });
});

describe("parseCriteriaList", () => {
  it("splits on commas, semicolons and lines, keeps case and drops duplicates", () => {
    expect(parseCriteriaList("K1, S3; B2\nk1 | S3")).toEqual(["K1", "S3", "B2"]);
  });
});

describe("buildEvidenceRows", () => {
  const table = parseCsv(
    [
      "Ref,Title,Date,KSBs,Hours,Description",
      'EV-1,Ring final,12/03/2026,"K1, S3",1.5,Installed and tested',
      "EV-2,,12/03/2026,,,",
      "EV-3,Bad date,someday,,,",
      "EV-4,Odd hours,13/03/2026,,lots,",
      "EV-1,Ring final (updated),12/03/2026,K1,2,",
      ",No ref,14/03/2026,,,",
    ].join("\n"),
  );
  const result = buildEvidenceRows(table, guessColumnMapping(table.headers));

  it("maps valid rows and keeps the last row for a repeated reference", () => {
    expect(result.rows.map((row) => row.title)).toEqual([
      "Ring final (updated)",
      "Odd hours",
      "No ref",
    ]);
    expect(result.rows[0]).toMatchObject({
      externalRef: "EV-1",
      evidenceDate: "2026-03-12",
      criteria: ["K1"],
      offTheJobMinutes: 120,
    });
    expect(result.rows[2]?.externalRef).toBeNull();
  });

  it("reports rows it skipped or could not fully read, by spreadsheet line", () => {
    expect(result.problems).toEqual([
      { line: 3, message: "No title." },
      { line: 4, message: 'The date "someday" was not recognised.' },
      { line: 5, message: 'The time "lots" was not recognised, so it was left blank.' },
    ]);
  });

  it("produces rows the server accepts", () => {
    expect(EVIDENCE_IMPORT_SCHEMA.safeParse({ rows: result.rows }).success).toBe(true);
  });
});

describe("EVIDENCE_SCHEMA", () => {
  it("turns blank optional text into null", () => {
    const parsed = EVIDENCE_SCHEMA.parse({
      title: "Ring final",
      evidenceDate: "2026-03-12",
      module: "",
      externalRef: "  ",
    });
    expect(parsed).toMatchObject({ module: null, externalRef: null, criteria: [] });
    expect(parsed.offTheJobMinutes).toBeNull();
  });

  it("rejects negative time and batches over 100 rows", () => {
    expect(
      EVIDENCE_SCHEMA.safeParse({ title: "A", evidenceDate: "2026-03-12", offTheJobMinutes: -5 })
        .success,
    ).toBe(false);
    const row = { title: "A", evidenceDate: "2026-03-12" };
    expect(EVIDENCE_IMPORT_SCHEMA.safeParse({ rows: Array(101).fill(row) }).success).toBe(false);
  });
});
