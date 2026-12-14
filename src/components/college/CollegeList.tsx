import { FileText, Paperclip } from "lucide-react";
import type { CollegeItemSummaryDto } from "@/lib/db/queries/college";
import {
  COLLEGE_KIND_LABELS,
  COLLEGE_STATUS_LABELS,
  collegeDateLabel,
  formatMetric,
} from "@/lib/format";
import { GroupedList, ListRow } from "@/components/ui/GroupedList";
import { ICON_PROPS } from "@/components/ui/icon";
import { StatusDot, Tag } from "@/components/ui/Tag";

function groupByModule(
  items: readonly CollegeItemSummaryDto[],
): Array<[string, CollegeItemSummaryDto[]]> {
  const groups = new Map<string, CollegeItemSummaryDto[]>();
  for (const item of items) groups.set(item.module, [...(groups.get(item.module) ?? []), item]);
  return [...groups.entries()].sort(([a], [b]) => a.localeCompare(b));
}

type CollegeListProps = { items: CollegeItemSummaryDto[]; todayKey: string };

/** Inset grouped lists, one per module, newest date first within each. */
export function CollegeList({ items, todayKey }: CollegeListProps): React.ReactElement {
  return (
    <div className="flex flex-col gap-6">
      {groupByModule(items).map(([module, moduleItems]) => (
        <GroupedList key={module} header={module}>
          {moduleItems.map((item) => (
            <ListRow
              key={item.id}
              href={`/college/${item.id}`}
              leading={<FileText {...ICON_PROPS} aria-hidden />}
              title={item.title}
              subtitle={`${COLLEGE_KIND_LABELS[item.kind]} · ${collegeDateLabel(item.status, item.itemDate, todayKey)}`}
              trailing={
                <>
                  {item.fileCount > 0 ? (
                    <span className="hidden items-center gap-1 sm:flex">
                      <Paperclip {...ICON_PROPS} size={14} aria-hidden />
                      <span className="sr-only">Files:</span>
                      {formatMetric(item.fileCount)}
                    </span>
                  ) : null}
                  {item.grade ? (
                    <Tag tone="accent">{item.grade}</Tag>
                  ) : (
                    <Tag className="gap-1.5">
                      <StatusDot isActive={item.status === "in_progress"} />
                      {COLLEGE_STATUS_LABELS[item.status]}
                    </Tag>
                  )}
                </>
              }
            />
          ))}
        </GroupedList>
      ))}
    </div>
  );
}
