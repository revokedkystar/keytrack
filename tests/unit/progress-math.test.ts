import { describe, expect, it } from "vitest";
import {
  buildChartSeries,
  currentWeekStreak,
  dayKeyToTimestamp,
  startOfUtcWeek,
  summarise,
  toDayKey,
  type ProgressLogLike,
} from "@/lib/progress-math";

// A Tuesday.
const NOW = new Date("2026-12-08T15:00:00.000Z");

function log(day: string, options: Partial<Omit<ProgressLogLike, "date">> = {}): ProgressLogLike {
  return {
    date: dayKeyToTimestamp(day),
    title: "Entry",
    isMilestone: false,
    category: "work",
    skills: [],
    ...options,
  };
}

describe("buildChartSeries", () => {
  it("returns nothing without entries", () => {
    expect(buildChartSeries([], "ALL", NOW)).toEqual([]);
  });

  it("counts entries per day for 1M, gap-fills, and ends on today", () => {
    const series = buildChartSeries(
      [log("2026-12-01"), log("2026-12-05"), log("2026-12-05")],
      "1M",
      NOW,
    );
    expect(series).toHaveLength(30);
    expect(series.at(-1)).toMatchObject({ date: "2026-12-08", cumulative: 3 });
    expect(series.find((point) => point.date === "2026-12-04")).toMatchObject({
      value: 0,
      cumulative: 1,
    });
    expect(series.find((point) => point.date === "2026-12-05")).toMatchObject({
      value: 2,
      cumulative: 3,
    });
  });

  it("starts a short range at the real running count, not zero", () => {
    const series = buildChartSeries(
      [log("2025-01-01"), log("2025-02-01"), log("2026-12-07")],
      "1M",
      NOW,
    );
    expect(series[0]?.cumulative).toBe(2);
    expect(series.at(-1)?.cumulative).toBe(3);
  });

  it("buckets by ISO week for ALL and keeps milestone titles", () => {
    const series = buildChartSeries(
      [
        log("2026-11-30", { isMilestone: true, title: "Signed off on PAT testing" }),
        log("2026-12-02"),
        log("2026-12-08"),
      ],
      "ALL",
      NOW,
    );
    expect(series.map((point) => point.date)).toEqual(["2026-11-30", "2026-12-07"]);
    expect(series[0]).toMatchObject({
      value: 2,
      cumulative: 2,
      milestones: ["Signed off on PAT testing"],
    });
    expect(series[1]).toMatchObject({ value: 1, cumulative: 3 });
  });
});

describe("summarise", () => {
  it("counts entries, windows, skills, areas, streak and busiest week", () => {
    const summary = summarise(
      [
        log("2026-12-08", { skills: ["soldering", "fault-finding"] }),
        log("2026-12-02", { category: "learning", skills: ["soldering"] }),
        log("2026-11-25", { category: "reflection" }),
        log("2026-10-20", { isMilestone: true, title: "First solo job" }),
        log("2026-10-21"),
      ],
      NOW,
    );
    expect(summary).toEqual({
      entryCount: 5,
      milestoneCount: 1,
      last30Days: 3,
      previous30Days: 2,
      skillCount: 2,
      areaCount: 3,
      streakWeeks: 3,
      bestWeekCount: 2,
      bestWeekStart: "2026-10-19",
      latestMilestone: { title: "First solo job", date: "2026-10-20" },
    });
  });

  it("is all zeros for an empty log", () => {
    expect(summarise([], NOW)).toMatchObject({
      entryCount: 0,
      last30Days: 0,
      skillCount: 0,
      streakWeeks: 0,
      bestWeekStart: null,
      latestMilestone: null,
    });
  });
});

describe("currentWeekStreak", () => {
  it("still counts a streak when this week has no entry yet", () => {
    const weeks = new Set(["2026-11-30", "2026-11-23"]);
    expect(currentWeekStreak(weeks, NOW)).toBe(2);
  });

  it("is broken by an empty week", () => {
    expect(currentWeekStreak(new Set(["2026-11-23"]), NOW)).toBe(0);
  });
});

describe("dates", () => {
  it("keeps the calendar day across offsets", () => {
    expect(toDayKey(dayKeyToTimestamp("2026-03-29"))).toBe("2026-03-29");
  });

  it("starts weeks on Monday", () => {
    expect(toDayKey(startOfUtcWeek(new Date("2026-12-06T10:00:00Z")))).toBe("2026-11-30");
  });
});
