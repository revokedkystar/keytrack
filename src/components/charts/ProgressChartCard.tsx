import { CATEGORY_LABELS, formatDate, formatMetric, pluralise } from "@/lib/format";
import type { ProgressOverview } from "@/lib/db/queries/progress";
import { CHART_RANGES, PROGRESS_CATEGORIES, type ProgressFilter } from "@/lib/validators";
import { AllTimeProgressChart } from "@/components/charts/AllTimeProgressChart";
import { Card } from "@/components/ui/Card";
import { SegmentedNav } from "@/components/ui/SegmentedNav";

type ProgressChartCardProps = {
  overview: ProgressOverview;
  filter: ProgressFilter;
  /** Route the range and category links point at, e.g. "/" or "/progress". */
  basePath: string;
  showCategoryFilter?: boolean;
  title?: string;
};

const RANGE_LABELS: Record<ProgressFilter["range"], string> = {
  "1M": "1M",
  "3M": "3M",
  "1Y": "1Y",
  ALL: "All",
};

function hrefFor(basePath: string, filter: ProgressFilter): string {
  const params = new URLSearchParams();
  if (filter.range !== "ALL") params.set("range", filter.range);
  if (filter.category !== "all") params.set("category", filter.category);
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}

export function describeSeries(overview: ProgressOverview, filter: ProgressFilter): string {
  const first = overview.series[0];
  const last = overview.series[overview.series.length - 1];
  if (!first || !last) return "Nothing logged yet.";
  const scope = filter.category === "all" ? "All areas" : CATEGORY_LABELS[filter.category];
  return `${scope}: entries rose from ${formatMetric(first.cumulative - first.value)} on ${formatDate(first.date)} to ${formatMetric(last.cumulative)} on ${formatDate(last.date)}, with ${pluralise(overview.summary.milestoneCount, "milestone")}.`;
}

export function ProgressChartCard({
  overview,
  filter,
  basePath,
  showCategoryFilter = true,
  title = "Entries over time",
}: ProgressChartCardProps): React.ReactElement {
  return (
    <Card aria-labelledby="progress-chart-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="progress-chart-title" className="text-headline text-label">
            {title}
          </h2>
          <p className="text-footnote text-label-secondary tabular-nums">
            {pluralise(overview.summary.entryCount, "entry", "entries")},{" "}
            {pluralise(overview.summary.milestoneCount, "milestone")}
          </p>
        </div>
        <SegmentedNav
          label="Chart range"
          items={CHART_RANGES.map((range) => ({
            href: hrefFor(basePath, { ...filter, range }),
            label: RANGE_LABELS[range],
            isSelected: filter.range === range,
          }))}
        />
      </div>

      {showCategoryFilter ? (
        <SegmentedNav
          label="Area"
          className="self-start"
          items={[
            {
              href: hrefFor(basePath, { ...filter, category: "all" }),
              label: "All",
              isSelected: filter.category === "all",
            },
            ...PROGRESS_CATEGORIES.map((category) => ({
              href: hrefFor(basePath, { ...filter, category }),
              label: CATEGORY_LABELS[category] ?? category,
              isSelected: filter.category === category,
            })),
          ]}
        />
      ) : null}

      <AllTimeProgressChart
        points={overview.series}
        range={filter.range}
        summary={describeSeries(overview, filter)}
      />

      <p className="flex items-center gap-2 text-caption text-label-secondary">
        <span aria-hidden className="inline-block size-2.5 rounded-full border-2 border-accent" />
        Rings mark milestones. Drag across the chart or use the arrow keys to inspect a point.
      </p>
    </Card>
  );
}
