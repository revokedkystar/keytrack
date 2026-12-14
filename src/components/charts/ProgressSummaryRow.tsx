import { formatDate, formatMetric, pluralise } from "@/lib/format";
import type { ProgressSummary } from "@/lib/progress-math";
import { SummaryCard } from "@/components/charts/SummaryCard";

function describeChange(current: number, previous: number): string {
  if (current === 0 && previous === 0) return "Nothing logged yet";
  if (previous === 0) return "Nothing in the 30 days before";
  const difference = current - previous;
  if (difference === 0) return "Same as the 30 days before";
  return `${formatMetric(Math.abs(difference))} ${difference > 0 ? "more" : "fewer"} than the 30 days before`;
}

function describeStreak(weeks: number): string {
  if (weeks === 0) return "Log this week to start a streak";
  return `Active streak: ${pluralise(weeks, "week")}`;
}

export function ProgressSummaryRow({ summary }: { summary: ProgressSummary }): React.ReactElement {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <SummaryCard
        label="Total entries"
        value={formatMetric(summary.entryCount)}
        detail={
          summary.latestMilestone
            ? `${pluralise(summary.milestoneCount, "milestone")}, latest ${formatDate(summary.latestMilestone.date, "short")}`
            : "No milestones yet"
        }
        isHighlighted
      />
      <SummaryCard
        label="Last 30 days"
        value={formatMetric(summary.last30Days)}
        unit={summary.last30Days === 1 ? "entry" : "entries"}
        detail={describeChange(summary.last30Days, summary.previous30Days)}
      />
      <SummaryCard
        label="Skills covered"
        value={formatMetric(summary.skillCount)}
        unit={`across ${pluralise(summary.areaCount, "area")}`}
        detail={describeStreak(summary.streakWeeks)}
      />
      <SummaryCard
        label="Most active week"
        value={formatMetric(summary.bestWeekCount)}
        unit={summary.bestWeekCount === 1 ? "entry" : "entries"}
        detail={
          summary.bestWeekStart
            ? `Week of ${formatDate(summary.bestWeekStart, "medium")}`
            : "No entries yet"
        }
      />
    </div>
  );
}
