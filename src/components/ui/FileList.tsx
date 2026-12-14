"use client";

import { Download, FileText, Trash } from "lucide-react";
import { useState, useTransition } from "react";
import { formatDate } from "@/lib/format";
import type { Result } from "@/lib/result";
import { formatBytes } from "@/lib/storage-keys";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ICON_PROPS } from "@/components/ui/icon";

export type StoredFile = {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  createdAt: string;
};

type FileListProps = {
  files: StoredFile[];
  /** Server Action returning a short-lived download link for { id }. */
  getDownloadUrl: (input: unknown) => Promise<Result<{ url: string }>>;
  /** Server Action that deletes { id } and its stored object. */
  remove: (input: unknown) => Promise<Result<{ id: string }>>;
};

export function FileList({ files, getDownloadUrl, remove }: FileListProps): React.ReactElement {
  const [removing, setRemoving] = useState<StoredFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function download(file: StoredFile): void {
    startTransition(async () => {
      const result = await getDownloadUrl({ id: file.id });
      if (result.ok) window.location.assign(result.data.url);
      else setError(result.error);
    });
  }

  function confirmRemove(): void {
    const target = removing;
    if (!target) return;
    startTransition(async () => {
      const result = await remove({ id: target.id });
      if (result.ok) setRemoving(null);
      else setError(result.error);
    });
  }

  if (files.length === 0) {
    return <p className="text-subheadline text-label-secondary">No files yet.</p>;
  }

  return (
    <>
      <ul className="overflow-hidden rounded-card bg-elevated">
        {files.map((file) => (
          <li
            key={file.id}
            className="relative flex min-h-11 items-center gap-3 py-2 pr-2 pl-4 after:absolute after:right-0 after:bottom-0 after:left-4 after:h-px after:scale-y-50 after:bg-separator last:after:hidden"
          >
            <FileText {...ICON_PROPS} className="shrink-0 text-label-secondary" aria-hidden />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-subheadline text-label">{file.fileName}</span>
              <span className="text-caption text-label-secondary tabular-nums">
                {formatBytes(file.fileSizeBytes)} · {formatDate(file.createdAt, "medium")}
              </span>
            </span>
            <Button
              variant="plain"
              size="icon"
              aria-label={`Download ${file.fileName}`}
              onClick={() => download(file)}
              disabled={isPending}
            >
              <Download {...ICON_PROPS} aria-hidden />
            </Button>
            <Button
              variant="plain"
              size="icon"
              aria-label={`Remove ${file.fileName}`}
              onClick={() => setRemoving(file)}
              disabled={isPending}
            >
              <Trash {...ICON_PROPS} aria-hidden />
            </Button>
          </li>
        ))}
      </ul>
      {error ? (
        <p role="alert" className="mt-2 text-footnote text-accent-text">
          {error}
        </p>
      ) : null}
      <ConfirmDialog
        isOpen={removing !== null}
        title="Remove this file?"
        description={removing?.fileName ?? ""}
        confirmLabel="Remove file"
        isPending={isPending}
        onConfirm={confirmRemove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}
