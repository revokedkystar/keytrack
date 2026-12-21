"use client";

import { X } from "lucide-react";
import Image from "next/image";
import { useState, useTransition } from "react";
import { removeEvidenceFile } from "@/actions/evidence.actions";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ICON_PROPS } from "@/components/ui/icon";

export type EvidencePhoto = {
  id: string;
  fileName: string;
  /** Short-lived signed link, made when the page rendered. */
  url: string;
};

/** Square thumbnails; each opens the full photo in a new tab. */
export function EvidencePhotos({ photos }: { photos: EvidencePhoto[] }): React.ReactElement | null {
  const [removing, setRemoving] = useState<EvidencePhoto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (photos.length === 0) return null;

  function confirmRemove(): void {
    const target = removing;
    if (!target) return;
    startTransition(async () => {
      const result = await removeEvidenceFile({ id: target.id });
      if (result.ok) setRemoving(null);
      else setError(result.error);
    });
  }

  return (
    <>
      <ul className="grid grid-cols-3 gap-0.5 overflow-hidden rounded-small sm:grid-cols-4">
        {photos.map((photo) => (
          <li key={photo.id} className="group relative aspect-square bg-fill">
            <a
              href={photo.url}
              target="_blank"
              rel="noreferrer"
              className="block size-full"
              aria-label={`Open ${photo.fileName}`}
            >
              {/* Signed URLs change on every render, so the optimiser would cache nothing. */}
              <Image
                src={photo.url}
                alt={photo.fileName}
                fill
                unoptimized
                sizes="(min-width: 640px) 25vw, 33vw"
                className="object-cover"
              />
            </a>
            <button
              type="button"
              onClick={() => setRemoving(photo)}
              aria-label={`Remove ${photo.fileName}`}
              className="absolute top-1.5 right-1.5 flex size-7 items-center justify-center rounded-control material-thick text-label after:absolute after:-inset-2"
            >
              <X {...ICON_PROPS} size={14} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <ConfirmDialog
        isOpen={removing !== null}
        title="Remove this photo?"
        description={removing?.fileName ?? ""}
        confirmLabel="Remove photo"
        isPending={isPending}
        error={error}
        onConfirm={confirmRemove}
        onClose={() => {
          setRemoving(null);
          setError(null);
        }}
      />
    </>
  );
}
