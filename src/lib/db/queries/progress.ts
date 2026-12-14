import "server-only";
import { asc, desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/lib/db";
import { progressLogs } from "@/lib/db/schema";
import { CACHE_TAGS } from "@/lib/db/queries/tags";
import {
  buildChartSeries,
  summarise,
  type ChartPoint,
  type ProgressLogLike,
  type ProgressSummary,
} from "@/lib/progress-math";
import type { ProgressCategory, ProgressFilter } from "@/lib/validators";

export type ProgressLogDto = {
  id: string;
  date: string;
  category: ProgressCategory;
  title: string;
  cumulativeTotal: number;
  isMilestone: boolean;
  notes: string;
  skills: string[];
};

export type ProgressOverview = {
  series: ChartPoint[];
  summary: ProgressSummary;
};

async function getAllLogsForChart(): Promise<ProgressLogLike[]> {
  "use cache";
  cacheTag(CACHE_TAGS.progress);
  cacheLife("hours");
  return getDb()
    .select({
      date: progressLogs.date,
      title: progressLogs.title,
      isMilestone: progressLogs.isMilestone,
      category: progressLogs.category,
      skills: progressLogs.skills,
    })
    .from(progressLogs)
    .orderBy(asc(progressLogs.date));
}

/** Aggregation happens here on the server; the chart receives finished points. */
export async function getProgressOverview(
  filter: ProgressFilter,
  now: Date,
): Promise<ProgressOverview> {
  const logs = await getAllLogsForChart();
  const filtered =
    filter.category === "all" ? logs : logs.filter((log) => log.category === filter.category);
  return {
    series: buildChartSeries(filtered, filter.range, now),
    summary: summarise(filtered, now),
  };
}

export type CategoryTotal = { category: string; count: number };
export type SkillCount = { skill: string; count: number };
export type CoverageDto = { areas: CategoryTotal[]; skills: SkillCount[] };

const TOP_SKILLS = 12;

/** Entries per area and the most practised skills, for the coverage card. */
export async function getCoverage(): Promise<CoverageDto> {
  const logs = await getAllLogsForChart();
  const areas = new Map<string, number>();
  const skills = new Map<string, number>();
  for (const log of logs) {
    areas.set(log.category, (areas.get(log.category) ?? 0) + 1);
    for (const skill of log.skills) skills.set(skill, (skills.get(skill) ?? 0) + 1);
  }
  return {
    areas: [...areas]
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count),
    skills: [...skills]
      .map(([skill, count]) => ({ skill, count }))
      .sort((a, b) => b.count - a.count || a.skill.localeCompare(b.skill))
      .slice(0, TOP_SKILLS),
  };
}

function toDto(row: typeof progressLogs.$inferSelect): ProgressLogDto {
  return {
    id: row.id,
    date: row.date.toISOString(),
    category: row.category as ProgressCategory,
    title: row.title,
    cumulativeTotal: row.cumulativeTotal,
    isMilestone: row.isMilestone,
    notes: row.notes ?? "",
    skills: row.skills,
  };
}

export async function getRecentProgressLogs(
  category: ProgressFilter["category"],
  limit: number,
): Promise<ProgressLogDto[]> {
  "use cache";
  cacheTag(CACHE_TAGS.progress);
  cacheLife("hours");
  const db = getDb();
  const rows = await db
    .select()
    .from(progressLogs)
    .where(category === "all" ? undefined : eq(progressLogs.category, category))
    .orderBy(desc(progressLogs.date), desc(progressLogs.createdAt))
    .limit(limit);
  return rows.map(toDto);
}
