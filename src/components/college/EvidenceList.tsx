import { Camera, ClipboardCheck } from "lucide-react";
import type { EvidenceSummaryDto } from "@/lib/db/queries/evidence";
import { formatDate, formatMetric, formatMinutes } from "@/lib/format";
import { GroupedList, ListRow } from "@/components/ui/GroupedList";
import { ICON_PROPS } from "@/components/ui/icon";
import { Tag } from "@/components/ui/Tag";

function groupByMonth(items: readonly EvidenceSummaryDto[]): Array<[string, EvidenceSummaryDto[]]> {
  const groups = new Map<string, EvidenceSummaryDto[]>();
  for (const item of items) {
    const month = formatDate(item.evidenceDate, "month");
    groups.set(month, [...(groups.get(month) ?? []), item]);
  }
  return [...groups.entries()];
}

function subtitle(item: EvidenceSummaryDto): string {
  return [
    formatDate(item.evidenceDate, "medium"),
    item.externalRef,
    item.criteria.length > 0 ? item.criteria.join(", ") : item.module,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** Inset grouped lists by month, newest first, as OneFile shows a learning journal. */
export function EvidenceList({ items }: { items: EvidenceSummaryDto[] }): React.ReactElement {
  return (
    <div className="flex flex-col gap-6">
      {groupByMonth(items).map(([month, monthItems]) => (
        <GroupedList key={month} header={month}>
          {monthItems.map((item) => (
            <ListRow
              key={item.id}
              href={`/college/evidence/${item.id}`}
              leading={<ClipboardCheck {...ICON_PROPS} aria-hidden />}
              title={item.title}
              subtitle={subtitle(item)}
              trailing={
                <>
                  {item.fileCount > 0 ? (
                    <span className="hidden items-center gap-1 sm:flex">
                      <Camera {...ICON_PROPS} size={14} aria-hidden />
                      <span className="sr-only">Photos and files:</span>
                      {formatMetric(item.fileCount)}
                    </span>
                  ) : null}
                  {item.offTheJobMinutes ? (
                    <span className="hidden sm:inline">{formatMinutes(item.offTheJobMinutes)}</span>
                  ) : null}
                  {item.source === "onefile" ? (
                    <span className="hidden sm:flex">
                      <Tag>OneFile</Tag>
                    </span>
                  ) : null}
                </>
              }
            />
          ))}
        </GroupedList>
      ))}
    </div>
  );
}
