/*
 * Export formatting. Generic over table rows so a new column or table shows up in the export
 * without code changes (CLAUDE.md: keep /api/export working when the schema changes).
 */

export type ExportRow = Record<string, unknown>;
export type ExportBundle = Record<string, ExportRow[]>;

const SECTION_TITLES: Record<string, string> = {
  progress_logs: "Progress logs",
  media_items: "Photos",
  diary_entries: "Diary",
  projects: "Projects",
  project_assets: "Project files",
  college_items: "College",
  college_files: "College files",
  college_evidence: "Evidence",
  college_evidence_files: "Evidence files",
};

/** Long Markdown fields render as body text rather than as a bullet. */
const BODY_FIELDS = new Set([
  "contentMd",
  "buildLogMd",
  "notes",
  "summary",
  "caption",
  "notesMd",
  "descriptionMd",
]);
const HEADING_FIELDS = ["title", "fileName", "slug", "id"] as const;

export function serialiseValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(serialiseValue).join(", ");
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function toJsonSafe(
  bundle: ExportBundle,
): Record<string, Array<Record<string, string | number | boolean | null | string[]>>> {
  const out: Record<
    string,
    Array<Record<string, string | number | boolean | null | string[]>>
  > = {};
  for (const [table, rows] of Object.entries(bundle)) {
    out[table] = rows.map((row) => {
      const safe: Record<string, string | number | boolean | null | string[]> = {};
      for (const [key, value] of Object.entries(row)) {
        if (value instanceof Date) safe[key] = value.toISOString();
        else if (Array.isArray(value)) safe[key] = value.map(serialiseValue);
        else if (
          typeof value === "number" ||
          typeof value === "boolean" ||
          typeof value === "string"
        )
          safe[key] = value;
        else if (value === null || value === undefined) safe[key] = null;
        else safe[key] = serialiseValue(value);
      }
      return safe;
    });
  }
  return out;
}

function headingFor(row: ExportRow): string {
  for (const field of HEADING_FIELDS) {
    const value = row[field];
    if (typeof value === "string" && value.length > 0) return value;
  }
  return "Untitled";
}

export function toMarkdown(bundle: ExportBundle, exportedAt: Date): string {
  const lines: string[] = [`# keytrack export`, ``, `Exported ${exportedAt.toISOString()}`, ``];
  for (const [table, rows] of Object.entries(bundle)) {
    lines.push(`## ${SECTION_TITLES[table] ?? table} (${rows.length})`, ``);
    for (const row of rows) {
      lines.push(`### ${headingFor(row)}`, ``);
      const bodies: Array<[string, string]> = [];
      for (const [key, value] of Object.entries(row)) {
        const text = serialiseValue(value);
        if (BODY_FIELDS.has(key)) {
          if (text.trim()) bodies.push([key, text]);
          continue;
        }
        lines.push(`- **${key}**: ${text}`);
      }
      for (const [key, text] of bodies) lines.push(``, `**${key}**`, ``, text);
      lines.push(``);
    }
  }
  return `${lines.join("\n").trimEnd()}\n`;
}
