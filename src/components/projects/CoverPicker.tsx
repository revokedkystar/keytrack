"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { setProjectCover } from "@/actions/project.actions";
import { cn } from "@/lib/cn";
import type { MediaItemDto } from "@/lib/db/queries/photos";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

type CoverPickerProps = {
  projectId: string;
  currentMediaId: string | null;
  photos: MediaItemDto[];
};

/** Choose the project cover from photos already in the vault. */
export function CoverPicker({
  projectId,
  currentMediaId,
  photos,
}: CoverPickerProps): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function choose(mediaId: string | null): void {
    startTransition(async () => {
      const result = await setProjectCover({ projectId, mediaId });
      if (result.ok) setIsOpen(false);
      else setError(result.error);
    });
  }

  return (
    <>
      <Button variant="gray" size="small" onClick={() => setIsOpen(true)}>
        Change cover
      </Button>
      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Choose a cover" size="wide">
        {photos.length === 0 ? (
          <p className="text-subheadline text-label-secondary">
            Upload photos first, then pick one here.
          </p>
        ) : (
          <ul className="grid grid-cols-3 gap-1 sm:grid-cols-4">
            {photos.map((photo) => (
              <li key={photo.id}>
                <button
                  type="button"
                  onClick={() => choose(photo.id)}
                  disabled={isPending}
                  aria-pressed={photo.id === currentMediaId}
                  aria-label={`Use ${photo.title}`}
                  className={cn(
                    "relative block aspect-square w-full press overflow-hidden rounded-lg bg-fill",
                    photo.id === currentMediaId && "outline-2 outline-offset-2 outline-accent",
                  )}
                >
                  <Image
                    src={photo.publicUrl}
                    alt={photo.caption || photo.title}
                    fill
                    sizes="25vw"
                    className="object-cover"
                    unoptimized={photo.publicUrl.toLowerCase().endsWith(".svg")}
                  />
                </button>
              </li>
            ))}
          </ul>
        )}
        {error ? (
          <p role="alert" className="mt-3 text-footnote text-accent-text">
            {error}
          </p>
        ) : null}
        {currentMediaId ? (
          <Button
            variant="plain"
            className="mt-3"
            onClick={() => choose(null)}
            disabled={isPending}
          >
            Remove cover
          </Button>
        ) : null}
      </Modal>
    </>
  );
}
