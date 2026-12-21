/*
 * Turns a CSV export (from OneFile, or any spreadsheet saved as CSV) into evidence rows. OneFile's
 * column names vary by provider and report, so columns are matched by name where possible and
 * the owner confirms the match before importing. Pure, so the browser preview and the unit tests
 * run the same code.
 */

export type CsvTable = { headers: string[]; rows: string[][] };

export const EVIDENCE_IMPORT_FIELDS = [
  "title",
  "evidenceDate",
  "externalRef",
  "module",
  "criteria",
  "hours",
  "descriptionMd",
] as const;
export type EvidenceImportField = (typeof EVIDENCE_IMPORT_FIELDS)[number];
export type ColumnMapping = Partial<Record<EvidenceImportField, number>>;

export const REQUIRED_IMPORT_FIELDS: readonly EvidenceImportField[] = ["title", "evidenceDate"];

export const EVIDENCE_FIELD_LABELS: Record<EvidenceImportField, string> = {
  title: "Title",
  evidenceDate: "Date",
  externalRef: "OneFile reference",
  module: "Module or unit",
  criteria: "Criteria or KSBs",
  hours: "Off-the-job hours",
  descriptionMd: "Description",
};

export type EvidenceImportRow = {
  title: string;
  evidenceDate: string;
  externalRef: string | null;
  module: string | null;
  criteria: string[];
  offTheJobMinutes: number | null;
  descriptionMd: string;
};

export type ImportProblem = { line: number; message: string };

const MAX_CRITERIA = 30;

/* CSV */

/** Picks the delimiter that appears most in the header line: Excel uses ";" in some locales. */
function detectDelimiter(text: string): string {
  const firstLine = text.slice(0, text.search(/\r?\n|$/));
  const counts = [",", ";", "\t"].map((delimiter) => ({
    delimiter,
    count: firstLine.split(delimiter).length - 1,
  }));
  const best = counts.reduce((a, b) => (b.count > a.count ? b : a));
  return best.count > 0 ? best.delimiter : ",";
}

/** RFC 4180 CSV: quoted fields, doubled quotes, and line breaks inside quotes. */
export function parseCsv(input: string): CsvTable {
  const text = input.replace(/^﻿/, "");
  const delimiter = detectDelimiter(text);
  const records: string[][] = [];
  let record: string[] = [];
  let field = "";
  let isQuoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (isQuoted) {
      if (char === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        isQuoted = false;
      } else {
        field += char;
      }
    } else if (char === '"' && field === "") {
      isQuoted = true;
    } else if (char === delimiter) {
      record.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      record.push(field);
      records.push(record);
      record = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (field !== "" || record.length > 0) {
    record.push(field);
    records.push(record);
  }

  const nonEmpty = records.filter((row) => row.some((cell) => cell.trim() !== ""));
  const [headerRow = [], ...rows] = nonEmpty;
  const headers = headerRow.map((header) => header.trim());
  return {
    headers,
    rows: rows.map((row) => headers.map((_, column) => (row[column] ?? "").trim())),
  };
}

/* Column matching */

/** Exact names first, then looser matches, so "Date" wins over "Date created" for the date. */
const HEADER_HINTS: Record<EvidenceImportField, readonly RegExp[]> = {
  title: [/^(evidence )?(title|name)$/i, /^(activity|subject|summary|evidence)$/i, /title|name/i],
  evidenceDate: [
    /^(evidence |activity )?date$/i,
    /^date (of activity|of evidence|completed|submitted)$/i,
    /date|completed|submitted/i,
  ],
  externalRef: [/^(evidence )?(ref|reference|id|no\.?|number)$/i, /\b(ref|reference|id)\b/i],
  module: [/^(module|unit|component|course|section)$/i, /module|unit/i],
  criteria: [/ksbs?|criteria|criterion|outcomes?|mapped|mapping|competenc/i],
  hours: [/off.?the.?job|\botj\b/i, /hours|duration|time spent/i],
  descriptionMd: [
    /^(description|details|notes|reflection|narrative|content|text|comments?)$/i,
    /description|reflection|notes|details/i,
  ],
};

export function guessColumnMapping(headers: readonly string[]): ColumnMapping {
  const mapping: ColumnMapping = {};
  const used = new Set<number>();
  for (const field of EVIDENCE_IMPORT_FIELDS) {
    for (const hint of HEADER_HINTS[field]) {
      const column = headers.findIndex((header, index) => !used.has(index) && hint.test(header));
      if (column !== -1) {
        mapping[field] = column;
        used.add(column);
        break;
      }
    }
  }
  return mapping;
}

/* Values */

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

function toDayKey(year: number, month: number, day: number): string | null {
  const date = new Date(Date.UTC(year, month - 1, day));
  const isReal =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return isReal ? date.toISOString().slice(0, 10) : null;
}

function monthNumber(name: string): number {
  return MONTHS.indexOf(name.slice(0, 3).toLowerCase()) + 1;
}

/**
 * ISO dates, UK day-first dates (12/03/2025, 12-03-25, 12.03.2025) and written dates
 * (12 March 2025, Mar 12, 2025). Any time after the date is ignored.
 */
export function parseFlexibleDate(value: string): string | null {
  const text = value.trim();
  let match = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(text);
  if (match) return toDayKey(Number(match[1]), Number(match[2]), Number(match[3]));

  match = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})(?!\d)/.exec(text);
  if (match) {
    const year = Number(match[3]);
    return toDayKey(year < 100 ? 2000 + year : year, Number(match[2]), Number(match[1]));
  }

  match = /^(?:[a-z]+,?\s+)?(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,})\.?,?\s+(\d{4})/i.exec(text);
  if (match) {
    const month = monthNumber(match[2] ?? "");
    return month ? toDayKey(Number(match[3]), month, Number(match[1])) : null;
  }

  match = /^(?:[a-z]+,?\s+)?([a-z]{3,})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/i.exec(text);
  if (match) {
    const month = monthNumber(match[1] ?? "");
    return month ? toDayKey(Number(match[3]), month, Number(match[2])) : null;
  }
  return null;
}

/**
 * "1.5", "1,5", "1:30", "1h 30m", "2 hours", "45 mins". A bare number means hours, because
 * off-the-job time is recorded in hours. Returns whole minutes, or null when blank or unreadable.
 */
export function parseDurationMinutes(value: string): number | null {
  const text = value.trim().toLowerCase();
  if (!text) return null;

  let match = /^(\d+):(\d{1,2})(?::\d{1,2})?$/.exec(text);
  if (match) return Number(match[1]) * 60 + Number(match[2]);

  match = /^(\d+(?:[.,]\d+)?)$/.exec(text);
  if (match) return Math.round(Number((match[1] ?? "").replace(",", ".")) * 60);

  match =
    /^(?:(\d+(?:[.,]\d+)?)\s*(?:h|hr|hrs|hour|hours))?\s*(?:(\d+)\s*(?:m|min|mins|minute|minutes))?$/.exec(
      text,
    );
  if (match && (match[1] || match[2])) {
    const hours = match[1] ? Number(match[1].replace(",", ".")) : 0;
    return Math.round(hours * 60 + Number(match[2] ?? 0));
  }
  return null;
}

/** 90 minutes becomes "1.5", so the edit form shows what a OneFile user would type. */
export function minutesToHoursText(minutes: number | null): string {
  if (minutes === null) return "";
  return String(Math.round((minutes / 60) * 100) / 100);
}

/** "K1, S3; B2" or one per line. Kept as written (KSB codes are case-sensitive), duplicates dropped. */
export function parseCriteriaList(value: string): string[] {
  const seen = new Set<string>();
  const criteria: string[] = [];
  for (const part of value.split(/[,;\n|]+/)) {
    const criterion = part.trim().slice(0, 40);
    const key = criterion.toLowerCase();
    if (criterion && !seen.has(key)) {
      seen.add(key);
      criteria.push(criterion);
    }
  }
  return criteria.slice(0, MAX_CRITERIA);
}

/* Rows */

function cell(row: readonly string[], column: number | undefined): string {
  return column === undefined ? "" : (row[column] ?? "").trim();
}

function optional(value: string, max: number): string | null {
  return value ? value.slice(0, max) : null;
}

/**
 * Maps each CSV row to an evidence row. Rows without a title or a readable date are reported,
 * not guessed. A reference that appears twice keeps its last row, matching how a re-import updates.
 */
export function buildEvidenceRows(
  table: CsvTable,
  mapping: ColumnMapping,
): { rows: EvidenceImportRow[]; problems: ImportProblem[] } {
  const byRef = new Map<string, EvidenceImportRow>();
  const withoutRef: EvidenceImportRow[] = [];
  const problems: ImportProblem[] = [];

  table.rows.forEach((row, index) => {
    // Line numbers match the file as opened in a spreadsheet: the header is line 1.
    const line = index + 2;
    const title = cell(row, mapping.title);
    const rawDate = cell(row, mapping.evidenceDate);
    const evidenceDate = parseFlexibleDate(rawDate);
    if (!title) {
      problems.push({ line, message: "No title." });
      return;
    }
    if (!evidenceDate) {
      problems.push({
        line,
        message: rawDate ? `The date "${rawDate.slice(0, 30)}" was not recognised.` : "No date.",
      });
      return;
    }
    const rawHours = cell(row, mapping.hours);
    const minutes = parseDurationMinutes(rawHours);
    if (rawHours && minutes === null) {
      problems.push({
        line,
        message: `The time "${rawHours.slice(0, 30)}" was not recognised, so it was left blank.`,
      });
    }
    const parsed: EvidenceImportRow = {
      title: title.slice(0, 160),
      evidenceDate,
      externalRef: optional(cell(row, mapping.externalRef), 120),
      module: optional(cell(row, mapping.module), 120),
      criteria: parseCriteriaList(cell(row, mapping.criteria)),
      offTheJobMinutes: minutes === null ? null : Math.min(minutes, 100_000),
      descriptionMd: cell(row, mapping.descriptionMd).slice(0, 100_000),
    };
    if (parsed.externalRef) byRef.set(parsed.externalRef, parsed);
    else withoutRef.push(parsed);
  });

  return { rows: [...byRef.values(), ...withoutRef], problems };
}
