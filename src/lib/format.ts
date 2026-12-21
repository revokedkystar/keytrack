/*
 * Formatting at the UI edge only. Everything formats in UTC so server and client render identical
 * text (no hydration mismatches) and calendar days match how they were stored.
 */

const LOCALE = "en-GB";

const DATE_FORMATS = {
  short: { day: "numeric", month: "short" },
  medium: { day: "numeric", month: "short", year: "numeric" },
  long: { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  month: { month: "long", year: "numeric" },
  monthShort: { month: "short" },
  monthYearShort: { month: "short", year: "2-digit" },
} as const satisfies Record<string, Intl.DateTimeFormatOptions>;

export type DateStyle = keyof typeof DATE_FORMATS;

const formatters = new Map<DateStyle, Intl.DateTimeFormat>();

function formatterFor(style: DateStyle): Intl.DateTimeFormat {
  let formatter = formatters.get(style);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(LOCALE, { ...DATE_FORMATS[style], timeZone: "UTC" });
    formatters.set(style, formatter);
  }
  return formatter;
}

/** Accepts an ISO timestamp or a YYYY-MM-DD day key. */
export function formatDate(value: string, style: DateStyle = "medium"): string {
  const date = value.length === 10 ? new Date(`${value}T00:00:00.000Z`) : new Date(value);
  return formatterFor(style).format(date);
}

const numberFormatter = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 1 });
const compactFormatter = new Intl.NumberFormat(LOCALE, {
  notation: "compact",
  maximumFractionDigits: 1,
});

export function formatMetric(value: number): string {
  return numberFormatter.format(value);
}

export function formatCompact(value: number): string {
  return Math.abs(value) >= 10_000 ? compactFormatter.format(value) : numberFormatter.format(value);
}

export function todayDayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function pluralise(count: number, singular: string, plural = `${singular}s`): string {
  return `${formatMetric(count)} ${count === 1 ? singular : plural}`;
}

export const CATEGORY_LABELS: Record<string, string> = {
  work: "On the job",
  learning: "Learning",
  reflection: "Reflection",
};

export const COLLEGE_KIND_LABELS: Record<string, string> = {
  assignment: "Assignment",
  coursework: "Coursework",
  notes: "Notes",
};

export const COLLEGE_STATUS_LABELS: Record<string, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  submitted: "Submitted",
  graded: "Graded",
};

export const LOCATION_LABELS: Record<string, string> = {
  lab: "Lab",
  workshop: "Workshop",
  shop: "Shop",
  desk: "Desk",
  build: "Build",
  field: "Field",
};

export const STATUS_LABELS: Record<string, string> = {
  idea: "Idea",
  in_progress: "In progress",
  completed: "Completed",
  archived: "Archived",
};

/** "Due 3 Jan", "Overdue, due 3 Jan" or "Handed in 3 Jan", from a status and a YYYY-MM-DD date. */
export function collegeDateLabel(status: string, itemDate: string, todayKey: string): string {
  const date = formatDate(itemDate, "medium");
  const isOpen = status === "not_started" || status === "in_progress";
  if (!isOpen) return `Handed in ${date}`;
  return itemDate < todayKey ? `Overdue, due ${date}` : `Due ${date}`;
}

export const EVIDENCE_SOURCE_LABELS: Record<string, string> = {
  manual: "Added here",
  onefile: "OneFile",
};

/** 90 becomes "1 h 30 min", 45 becomes "45 min", 120 becomes "2 h". */
export function formatMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${formatMetric(hours)} h` : `${formatMetric(hours)} h ${rest} min`;
}
