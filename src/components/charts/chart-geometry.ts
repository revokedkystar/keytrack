import type { ChartPoint } from "@/lib/progress-math";

/*
 * Pure mapping from server-aggregated points to drawing coordinates. Coordinates are percentages of
 * the plot box, so the SVG (viewBox 0..100, preserveAspectRatio none) and the HTML overlays (labels,
 * milestone rings, tooltip) line up at any width, and the server can render the chart on first paint.
 */

export type Tick = { value: number; y: number };
export type XTick = { index: number; x: number; date: string };
export type MilestoneMark = { index: number; x: number; y: number; titles: string[] };

export type ChartGeometry = {
  xs: number[];
  ys: number[];
  linePath: string;
  areaPath: string;
  yTicks: Tick[];
  xTicks: XTick[];
  milestones: MilestoneMark[];
  domain: [number, number];
};

/** Vertical breathing room so round caps and markers are never clipped. */
const PLOT_TOP = 6;
const PLOT_BOTTOM = 96;

export function niceStep(rawStep: number): number {
  if (rawStep <= 0 || !Number.isFinite(rawStep)) return 1;
  const exponent = Math.floor(Math.log10(rawStep));
  const fraction = rawStep / 10 ** exponent;
  const niceFraction =
    fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return niceFraction * 10 ** exponent;
}

export function niceDomain(
  min: number,
  max: number,
  tickCount: number,
): { domain: [number, number]; step: number } {
  if (min === max) {
    const pad = Math.max(1, Math.abs(max) * 0.1);
    return niceDomain(min - pad, max + pad, tickCount);
  }
  // The chart plots counts of entries, so ticks land on whole numbers (no "0.5 entries").
  const rawStep = niceStep((max - min) / tickCount);
  const step = rawStep < 1 ? 1 : rawStep === 2.5 ? 2 : rawStep;
  return { domain: [Math.floor(min / step) * step, Math.ceil(max / step) * step], step };
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

export function pickXTickIndices(length: number, maxTicks: number): number[] {
  if (length === 0) return [];
  if (length <= maxTicks) return Array.from({ length }, (_, index) => index);
  const step = (length - 1) / (maxTicks - 1);
  return Array.from({ length: maxTicks }, (_, tick) => Math.round(tick * step));
}

export function computeChartGeometry(
  points: readonly ChartPoint[],
  options: { startAtZero: boolean; yTickCount?: number; xTickCount?: number },
): ChartGeometry | null {
  if (points.length === 0) return null;
  const values = points.map((point) => point.cumulative);
  const rawMin = options.startAtZero ? 0 : Math.min(...values);
  const rawMax = Math.max(...values);
  const yTickCount = options.yTickCount ?? 4;
  const { domain, step } = niceDomain(rawMin, rawMax, yTickCount);
  const [low, high] = domain;
  const span = high - low || 1;

  const toY = (value: number): number =>
    round(PLOT_BOTTOM - ((value - low) / span) * (PLOT_BOTTOM - PLOT_TOP));
  const toX = (index: number): number =>
    points.length === 1 ? 50 : round((index / (points.length - 1)) * 100);

  const xs = points.map((_, index) => toX(index));
  const ys = values.map(toY);
  const linePath = xs.map((x, index) => `${index === 0 ? "M" : "L"}${x} ${ys[index]}`).join(" ");
  const areaPath = `${linePath} L${xs[xs.length - 1]} 100 L${xs[0]} 100 Z`;

  const yTicks: Tick[] = [];
  for (let value = low; value <= high + step / 2; value += step) {
    yTicks.push({ value: round(value), y: toY(value) });
  }

  const xTicks = pickXTickIndices(points.length, options.xTickCount ?? 5).map((index) => ({
    index,
    x: xs[index] ?? 0,
    date: points[index]?.date ?? "",
  }));

  const milestones: MilestoneMark[] = [];
  points.forEach((point, index) => {
    if (point.milestones.length > 0) {
      milestones.push({ index, x: xs[index] ?? 0, y: ys[index] ?? 0, titles: point.milestones });
    }
  });

  return { xs, ys, linePath, areaPath, yTicks, xTicks, milestones, domain };
}

/** Maps a pointer position (0..1 across the plot) to the nearest point index. */
export function indexFromRatio(ratio: number, length: number): number {
  if (length <= 1) return 0;
  const clamped = Math.min(1, Math.max(0, ratio));
  return Math.round(clamped * (length - 1));
}
