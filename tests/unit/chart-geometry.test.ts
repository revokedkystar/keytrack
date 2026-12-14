import { describe, expect, it } from "vitest";
import {
  computeChartGeometry,
  indexFromRatio,
  niceDomain,
  pickXTickIndices,
} from "@/components/charts/chart-geometry";
import type { ChartPoint } from "@/lib/progress-math";

function point(date: string, cumulative: number, milestones: string[] = []): ChartPoint {
  return { date, value: 1, cumulative, milestones };
}

describe("computeChartGeometry", () => {
  it("returns null with no points", () => {
    expect(computeChartGeometry([], { startAtZero: true })).toBeNull();
  });

  it("maps the series into the plot box, first point left and last point right", () => {
    const geometry = computeChartGeometry(
      [point("2026-12-01", 0), point("2026-12-02", 50), point("2026-12-03", 100)],
      {
        startAtZero: true,
      },
    );
    expect(geometry?.xs).toEqual([0, 50, 100]);
    expect(geometry?.domain).toEqual([0, 100]);
    expect(geometry?.ys[0]).toBe(96);
    expect(geometry?.ys[2]).toBe(6);
    expect(geometry?.linePath.startsWith("M0 96")).toBe(true);
    expect(geometry?.areaPath.endsWith("Z")).toBe(true);
  });

  it("marks milestones at their point", () => {
    const geometry = computeChartGeometry(
      [point("2026-12-01", 10), point("2026-12-08", 20, ["Board boots"])],
      {
        startAtZero: false,
      },
    );
    expect(geometry?.milestones).toEqual([
      { index: 1, x: 100, y: geometry?.ys[1], titles: ["Board boots"] },
    ]);
  });

  it("centres a single point", () => {
    expect(computeChartGeometry([point("2026-12-01", 5)], { startAtZero: true })?.xs).toEqual([50]);
  });
});

describe("axis helpers", () => {
  it("produces round tick steps", () => {
    expect(niceDomain(0, 1234, 4)).toEqual({ domain: [0, 1500], step: 500 });
    expect(niceDomain(7, 7, 4).domain[0]).toBeLessThan(7);
  });

  it("keeps ticks on whole numbers for small counts", () => {
    expect(niceDomain(0, 1, 4)).toEqual({ domain: [0, 1], step: 1 });
    expect(niceDomain(0, 9, 4)).toEqual({ domain: [0, 10], step: 2 });
  });

  it("spreads x ticks evenly and includes both ends", () => {
    expect(pickXTickIndices(100, 5)).toEqual([0, 25, 50, 74, 99]);
    expect(pickXTickIndices(3, 5)).toEqual([0, 1, 2]);
  });

  it("maps pointer ratios to the nearest point", () => {
    expect(indexFromRatio(0.49, 3)).toBe(1);
    expect(indexFromRatio(-1, 3)).toBe(0);
    expect(indexFromRatio(2, 3)).toBe(2);
  });
});
