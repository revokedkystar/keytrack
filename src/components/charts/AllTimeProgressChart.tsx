"use client";

import { useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { formatCompact, formatDate, formatMetric, pluralise } from "@/lib/format";
import type { ChartPoint } from "@/lib/progress-math";
import type { ChartRange } from "@/lib/validators";
import { computeChartGeometry, indexFromRatio } from "@/components/charts/chart-geometry";

type AllTimeProgressChartProps = {
  points: ChartPoint[];
  range: ChartRange;
  /** One-sentence description for screen readers and the figure caption. */
  summary: string;
  size?: "regular" | "compact";
};

/**
 * Apple Health style cumulative chart in plain SVG. Server-rendered in full (first paint, no
 * spinner); the client only adds the scrubbing tooltip. Milestones are rings, not just colour.
 */
export function AllTimeProgressChart({
  points,
  range,
  summary,
  size = "regular",
}: AllTimeProgressChartProps): React.ReactElement {
  const plotRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const tableId = useId();

  const geometry = useMemo(
    () =>
      computeChartGeometry(points, {
        startAtZero: range === "ALL",
        xTickCount: size === "compact" ? 4 : 5,
      }),
    [points, range, size],
  );

  if (!geometry) {
    return (
      <div className="flex h-48 items-center justify-center rounded-small bg-fill text-subheadline text-label-secondary">
        No progress logged in this range yet.
      </div>
    );
  }

  const tickStyle = range === "1M" || range === "3M" ? "short" : "monthYearShort";
  const active = activeIndex === null ? null : points[activeIndex];
  const activeX = activeIndex === null ? 0 : (geometry.xs[activeIndex] ?? 0);
  const activeY = activeIndex === null ? 0 : (geometry.ys[activeIndex] ?? 0);

  function updateFromPointer(clientX: number): void {
    const plot = plotRef.current;
    if (!plot) return;
    const rect = plot.getBoundingClientRect();
    setActiveIndex(indexFromRatio((clientX - rect.left) / rect.width, points.length));
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>): void {
    const last = points.length - 1;
    const keys: Record<string, number> = {
      ArrowLeft: Math.max(0, (activeIndex ?? last) - 1),
      ArrowRight: Math.min(last, (activeIndex ?? -1) + 1),
      Home: 0,
      End: last,
    };
    const next = keys[event.key];
    if (next !== undefined) {
      event.preventDefault();
      setActiveIndex(next);
    } else if (event.key === "Escape") {
      setActiveIndex(null);
    }
  }

  return (
    <figure className="flex flex-col gap-2">
      <figcaption className="sr-only">{summary}</figcaption>
      <div className="flex">
        <div
          ref={plotRef}
          role="group"
          aria-label={summary}
          aria-describedby={tableId}
          tabIndex={0}
          onPointerMove={(event) => updateFromPointer(event.clientX)}
          onPointerDown={(event) => updateFromPointer(event.clientX)}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse") setActiveIndex(null);
          }}
          onBlur={() => setActiveIndex(null)}
          onKeyDown={handleKeyDown}
          className={cn(
            "relative flex-1 cursor-crosshair touch-pan-y rounded-small focus-visible:outline-offset-4",
            size === "compact" ? "h-44 md:h-52" : "h-56 md:h-72",
          )}
        >
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
            aria-hidden
          >
            {geometry.yTicks.map((tick) => (
              <line
                key={tick.value}
                x1="0"
                x2="100"
                y1={tick.y}
                y2={tick.y}
                className="stroke-chart-grid"
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
            ))}
            <path d={geometry.areaPath} className="fill-accent-area" />
            <path
              d={geometry.linePath}
              fill="none"
              className="stroke-accent"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            {activeIndex !== null ? (
              <line
                x1={activeX}
                x2={activeX}
                y1="0"
                y2="100"
                className="stroke-label-secondary"
                strokeWidth="1"
                strokeDasharray="3 3"
                vectorEffect="non-scaling-stroke"
              />
            ) : null}
          </svg>

          {geometry.milestones.map((milestone) => (
            <span
              key={milestone.index}
              aria-hidden
              title={milestone.titles.join(", ")}
              className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent bg-canvas"
              style={{ left: `${milestone.x}%`, top: `${milestone.y}%` }}
            />
          ))}

          {active ? (
            <>
              <span
                aria-hidden
                className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent ring-2 ring-canvas"
                style={{ left: `${activeX}%`, top: `${activeY}%` }}
              />
              <div
                role="status"
                className="pointer-events-none absolute top-0 z-10 w-max max-w-56 rounded-small material-thick px-3 py-2 shadow-floating"
                style={{
                  left: `clamp(0px, calc(${activeX}% - 80px), calc(100% - 160px))`,
                }}
              >
                <p className="text-caption text-label-secondary tabular-nums">
                  {range === "1M" || range === "3M"
                    ? formatDate(active.date, "medium")
                    : `Week of ${formatDate(active.date, "medium")}`}
                </p>
                <p className="text-headline text-label tabular-nums">
                  {pluralise(active.cumulative, "entry", "entries")} in total
                </p>
                <p className="text-footnote text-label-secondary tabular-nums">
                  {active.value > 0
                    ? `${pluralise(active.value, "entry", "entries")} logged`
                    : "Nothing logged"}
                </p>
                {active.milestones.length > 0 ? (
                  <p className="mt-1 text-footnote text-accent-text">
                    Milestone: {active.milestones.join(", ")}
                  </p>
                ) : null}
              </div>
            </>
          ) : null}
        </div>

        <div aria-hidden className="relative w-11 shrink-0">
          {geometry.yTicks.map((tick) => (
            <span
              key={tick.value}
              className="absolute right-0 -translate-y-1/2 text-caption text-chart-muted tabular-nums"
              style={{ top: `${tick.y}%` }}
            >
              {formatCompact(tick.value)}
            </span>
          ))}
        </div>
      </div>

      <div aria-hidden className="relative mr-11 h-4">
        {geometry.xTicks.map((tick, position) => (
          <span
            key={tick.index}
            className={cn(
              "absolute text-caption whitespace-nowrap text-chart-muted tabular-nums",
              position === 0
                ? "translate-x-0"
                : position === geometry.xTicks.length - 1
                  ? "-translate-x-full"
                  : "-translate-x-1/2",
            )}
            style={{ left: `${tick.x}%` }}
          >
            {formatDate(tick.date, tickStyle)}
          </span>
        ))}
      </div>

      <table id={tableId} className="sr-only">
        <caption>Progress by {range === "1M" || range === "3M" ? "day" : "week"}</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Entries</th>
            <th scope="col">Running total</th>
            <th scope="col">Milestones</th>
          </tr>
        </thead>
        <tbody>
          {points
            .filter((point) => point.value > 0 || point.milestones.length > 0)
            .map((point) => (
              <tr key={point.date}>
                <td>{formatDate(point.date, "medium")}</td>
                <td>{formatMetric(point.value)}</td>
                <td>{formatMetric(point.cumulative)}</td>
                <td>{point.milestones.join(", ")}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </figure>
  );
}
