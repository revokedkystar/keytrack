"use client";

import { Flag } from "lucide-react";
import { useState, useTransition } from "react";
import { deleteProgressLog } from "@/actions/progress.actions";
import { CATEGORY_LABELS, formatDate } from "@/lib/format";
import type { ProgressLogDto } from "@/lib/db/queries/progress";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { GroupedList, ListRow } from "@/components/ui/GroupedList";
import { ICON_PROPS_SMALL } from "@/components/ui/icon";
import { Modal } from "@/components/ui/Modal";
import { ProgressLogForm } from "@/components/progress/ProgressLogForm";

type ProgressHistoryProps = { logs: ProgressLogDto[] };

function groupByMonth(logs: readonly ProgressLogDto[]): Array<[string, ProgressLogDto[]]> {
  const groups = new Map<string, ProgressLogDto[]>();
  for (const log of logs) {
    const key = log.date.slice(0, 7);
    groups.set(key, [...(groups.get(key) ?? []), log]);
  }
  return [...groups.entries()];
}

/** Grouped log history. Tap a row to edit it. */
export function ProgressHistory({ logs }: ProgressHistoryProps): React.ReactElement {
  const [editing, setEditing] = useState<ProgressLogDto | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState<ProgressLogDto | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeleting, startDelete] = useTransition();

  function confirmDelete(): void {
    const target = confirmingDelete;
    if (!target) return;
    startDelete(async () => {
      const result = await deleteProgressLog({ id: target.id });
      if (result.ok) {
        setConfirmingDelete(null);
        setDeleteError(null);
      } else {
        setDeleteError(result.error);
      }
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {groupByMonth(logs).map(([month, monthLogs]) => (
        <GroupedList key={month} header={formatDate(`${month}-01`, "month")}>
          {monthLogs.map((log) => (
            <ListRow
              key={log.id}
              title={log.title}
              subtitle={[
                CATEGORY_LABELS[log.category] ?? log.category,
                formatDate(log.date, "short"),
                log.skills.length > 0 ? log.skills.join(", ") : log.notes,
              ]
                .filter(Boolean)
                .join(" · ")}
              leading={
                log.isMilestone ? (
                  <Flag {...ICON_PROPS_SMALL} className="text-accent" aria-label="Milestone" />
                ) : (
                  <span aria-hidden className="inline-block size-4" />
                )
              }
              onClick={() => setEditing(log)}
              ariaLabel={`Edit ${log.title}`}
            />
          ))}
        </GroupedList>
      ))}

      <Modal isOpen={editing !== null} onClose={() => setEditing(null)} title="Edit entry">
        {editing ? (
          <ProgressLogForm
            key={editing.id}
            initialValues={{
              id: editing.id,
              date: editing.date.slice(0, 10),
              category: editing.category,
              title: editing.title,
              skills: editing.skills.join(", "),
              isMilestone: editing.isMilestone,
              notes: editing.notes,
            }}
            onDone={() => setEditing(null)}
            onDelete={() => {
              setConfirmingDelete(editing);
              setEditing(null);
            }}
          />
        ) : null}
      </Modal>

      <ConfirmDialog
        isOpen={confirmingDelete !== null}
        title="Delete this entry?"
        description={confirmingDelete?.title ?? ""}
        confirmLabel="Delete entry"
        isPending={isDeleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onClose={() => {
          setConfirmingDelete(null);
          setDeleteError(null);
        }}
      />
    </div>
  );
}
