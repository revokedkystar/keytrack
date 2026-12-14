import { cn } from "@/lib/cn";

type SummaryCardProps = {
  label: string;
  value: string;
  unit?: string;
  detail?: string;
  isHighlighted?: boolean;
};

/** Big numeric tile in the style of Apple Health summaries. */
export function SummaryCard({
  label,
  value,
  unit,
  detail,
  isHighlighted,
}: SummaryCardProps): React.ReactElement {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-card bg-surface p-4">
      <p
        className={cn(
          "text-footnote font-semibold",
          isHighlighted ? "text-accent-text" : "text-label-secondary",
        )}
      >
        {label}
      </p>
      <p className="flex items-baseline gap-1 tabular-nums">
        <span className="text-metric text-label">{value}</span>
        {unit ? (
          <span className="text-subheadline font-medium text-label-secondary">{unit}</span>
        ) : null}
      </p>
      {detail ? (
        <p className="truncate text-footnote text-label-secondary tabular-nums">{detail}</p>
      ) : null}
    </div>
  );
}
