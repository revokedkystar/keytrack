import type { ChartRange } from "@/lib/validators";

/*
 * Pure aggregation for the All-Time Progress Chart. Progress is counted in entries: every log of
 * work, learning or reflection adds one, so there is no points scale to game. Runs on the server (CLAUDE.md: aggregation never
 * happens in the browser) and is unit-tested. Days are UTC calendar days keyed as YYYY-MM-DD so a log
 * entered as "8 December" stays on 8 December regardless of server time zone.
 */

export type ProgressLogLike = {
  date: Date;
  title: string;
  isMilestone: boolean;
  category: string;
  skills: readonly string[];
};

export type Bucket = "day" | "week";

export type ChartPoint = {
  /** Bucket start, YYYY-MM-DD (UTC). */
  date: string;
  /** Entries logged inside the bucket. */
  value: number;
  /** All-time running count of entries at the end of the bucket. */
  cumulative: number;
  /** Titles of milestone entries inside the bucket. */
  milestones: string[];
};

export type ProgressSummary = {
  entryCount: number;
  milestoneCount: number;
  last30Days: number;
  previous30Days: number;
  skillCount: number;
  areaCount: number;
  /** Consecutive weeks (Monday to Sunday) with at least one entry. */
  streakWeeks: number;
  bestWeekCount: number;
  bestWeekStart: string | null;
  latestMilestone: { title: string; date: string } | null;
};

const DAY_MS = 86_400_000;

export function toDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function fromDayKey(key: string): Date {
  return new Date(`${key}T00:00:00.000Z`);
}

/** Stored at noon UTC so the calendar day survives any offset between -12h and +12h. */
export function dayKeyToTimestamp(key: string): Date {
  return new Date(`${key}T12:00:00.000Z`);
}

export function startOfUtcDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/** Weeks start on Monday, matching ISO weeks. */
export function startOfUtcWeek(date: Date): Date {
  const day = startOfUtcDay(date);
  const offset = (day.getUTCDay() + 6) % 7;
  return new Date(day.getTime() - offset * DAY_MS);
}

export function bucketStart(date: Date, bucket: Bucket): Date {
  return bucket === "week" ? startOfUtcWeek(date) : startOfUtcDay(date);
}

export function bucketForRange(range: ChartRange): Bucket {
  return range === "1M" || range === "3M" ? "day" : "week";
}

export function rangeStart(range: ChartRange, now: Date): Date | null {
  const today = startOfUtcDay(now);
  switch (range) {
    case "1M":
      return new Date(today.getTime() - 29 * DAY_MS);
    case "3M":
      return new Date(today.getTime() - 89 * DAY_MS);
    case "1Y":
      return new Date(today.getTime() - 364 * DAY_MS);
    case "ALL":
      return null;
  }
}

function stepBucket(date: Date, bucket: Bucket): Date {
  return new Date(date.getTime() + (bucket === "week" ? 7 : 1) * DAY_MS);
}

/**
 * Builds a gap-filled series for the requested range. The cumulative line always reflects the
 * all-time count, so a 1M view starts at the real running total rather than at zero.
 */
export function buildChartSeries(
  logs: readonly ProgressLogLike[],
  range: ChartRange,
  now: Date,
): ChartPoint[] {
  if (logs.length === 0) return [];
  const bucket = bucketForRange(range);
  const sorted = [...logs].sort((a, b) => a.date.getTime() - b.date.getTime());
  const firstLog = sorted[0];
  if (!firstLog) return [];

  const explicitStart = rangeStart(range, now);
  const start = bucketStart(explicitStart ?? firstLog.date, bucket);
  const end = bucketStart(now, bucket);

  const counts = new Map<string, { value: number; milestones: string[] }>();
  let baseline = 0;
  for (const log of sorted) {
    if (log.date < start) {
      baseline += 1;
      continue;
    }
    const key = toDayKey(bucketStart(log.date, bucket));
    const entry = counts.get(key) ?? { value: 0, milestones: [] };
    entry.value += 1;
    if (log.isMilestone) entry.milestones.push(log.title);
    counts.set(key, entry);
  }

  const lastLog = sorted[sorted.length - 1];
  const lastBucket = lastLog ? bucketStart(lastLog.date, bucket) : end;
  const finalBucket = lastBucket > end ? lastBucket : end;

  const points: ChartPoint[] = [];
  let running = baseline;
  for (let cursor = start; cursor <= finalBucket; cursor = stepBucket(cursor, bucket)) {
    const key = toDayKey(cursor);
    const entry = counts.get(key);
    const value = entry?.value ?? 0;
    running += value;
    points.push({ date: key, value, cumulative: running, milestones: entry?.milestones ?? [] });
  }
  return points;
}

export function summarise(logs: readonly ProgressLogLike[], now: Date): ProgressSummary {
  const today = startOfUtcDay(now);
  const last30Start = new Date(today.getTime() - 29 * DAY_MS);
  const previous30Start = new Date(last30Start.getTime() - 30 * DAY_MS);

  let last30Days = 0;
  let previous30Days = 0;
  let milestoneCount = 0;
  let latestMilestone: ProgressLogLike | null = null;
  const skills = new Set<string>();
  const areas = new Set<string>();
  const weekCounts = new Map<string, number>();

  for (const log of logs) {
    if (log.isMilestone) {
      milestoneCount += 1;
      if (!latestMilestone || log.date > latestMilestone.date) latestMilestone = log;
    }
    if (log.date >= last30Start) last30Days += 1;
    else if (log.date >= previous30Start) previous30Days += 1;
    for (const skill of log.skills) skills.add(skill);
    areas.add(log.category);
    const weekKey = toDayKey(startOfUtcWeek(log.date));
    weekCounts.set(weekKey, (weekCounts.get(weekKey) ?? 0) + 1);
  }

  let bestWeekCount = 0;
  let bestWeekStart: string | null = null;
  for (const [week, count] of weekCounts) {
    // Ties go to the most recent week, which is the more useful one to show.
    if (
      count > bestWeekCount ||
      (count === bestWeekCount && bestWeekStart && week > bestWeekStart)
    ) {
      bestWeekCount = count;
      bestWeekStart = week;
    }
  }

  return {
    entryCount: logs.length,
    milestoneCount,
    last30Days,
    previous30Days,
    skillCount: skills.size,
    areaCount: areas.size,
    streakWeeks: currentWeekStreak(new Set(weekCounts.keys()), today),
    bestWeekCount,
    bestWeekStart,
    latestMilestone: latestMilestone
      ? { title: latestMilestone.title, date: toDayKey(latestMilestone.date) }
      : null,
  };
}

/** A streak still counts if this week has no entry yet but last week does. */
export function currentWeekStreak(activeWeeks: ReadonlySet<string>, today: Date): number {
  const thisWeek = startOfUtcWeek(today);
  let cursor = activeWeeks.has(toDayKey(thisWeek))
    ? thisWeek
    : new Date(thisWeek.getTime() - 7 * DAY_MS);
  let streak = 0;
  while (activeWeeks.has(toDayKey(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - 7 * DAY_MS);
  }
  return streak;
}
