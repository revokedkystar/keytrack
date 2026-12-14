import Link from "next/link";
import { CATEGORY_LABELS, formatMetric, pluralise } from "@/lib/format";
import type { CoverageDto } from "@/lib/db/queries/progress";
import { Card, CardHeader } from "@/components/ui/Card";
import { Tag } from "@/components/ui/Tag";

/**
 * Entries per area as horizontal bars, then the most practised skills. Every bar also shows its
 * number, so length is never the only cue.
 */
export function CoverageCard({ coverage }: { coverage: CoverageDto }): React.ReactElement {
  const max = Math.max(1, ...coverage.areas.map((area) => area.count));
  return (
    <Card aria-labelledby="coverage-title" className="flex flex-col gap-5">
      <CardHeader
        titleId="coverage-title"
        title="Areas and skills"
        description="Where your entries go, and what you practise most"
      />
      <ul className="flex flex-col gap-3">
        {coverage.areas.map((area) => (
          <li key={area.category}>
            <Link
              href={`/progress?category=${area.category}`}
              scroll={false}
              className="group flex press flex-col gap-1.5 rounded-small"
            >
              <span className="flex items-baseline justify-between gap-2">
                <span className="text-subheadline font-medium text-label">
                  {CATEGORY_LABELS[area.category] ?? area.category}
                </span>
                <span className="text-footnote text-label-secondary tabular-nums">
                  {pluralise(area.count, "entry", "entries")}
                </span>
              </span>
              <span className="block h-2 overflow-hidden rounded-sm bg-fill">
                <span
                  className="block h-full rounded-sm bg-accent transition-opacity group-hover:opacity-80"
                  style={{ width: `${Math.max(2, (area.count / max) * 100)}%` }}
                />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-2">
        <h3 className="text-footnote font-semibold text-label-secondary">Top skills</h3>
        {coverage.skills.length > 0 ? (
          <ul className="flex flex-wrap gap-1.5" aria-label="Top skills">
            {coverage.skills.map((item) => (
              <li key={item.skill}>
                <Tag className="gap-1.5">
                  {item.skill}
                  <span className="text-label-tertiary tabular-nums">
                    {formatMetric(item.count)}
                  </span>
                </Tag>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-subheadline text-label-secondary">
            Add skills to your entries to see them here.
          </p>
        )}
      </div>
    </Card>
  );
}
