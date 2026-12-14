"use client";

import { useId, useState, useTransition } from "react";
import { deleteMediaItem, updateMediaItem } from "@/actions/photo.actions";
import { LOCATION_LABELS } from "@/lib/format";
import type { MediaItemDto } from "@/lib/db/queries/photos";
import type { FieldErrors } from "@/lib/result";
import { LOCATION_TAGS, type LocationTag } from "@/lib/validators";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Field, Input, Select, Textarea, describedBy } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";

type PhotoEditSheetProps = {
  item: MediaItemDto | null;
  onClose: () => void;
  onDeleted: (id: string) => void;
};

export function PhotoEditSheet({
  item,
  onClose,
  onDeleted,
}: PhotoEditSheetProps): React.ReactElement {
  return (
    <Modal isOpen={item !== null} onClose={onClose} title="Edit photo">
      {item ? (
        <PhotoEditForm key={item.id} item={item} onClose={onClose} onDeleted={onDeleted} />
      ) : null}
    </Modal>
  );
}

function PhotoEditForm({
  item,
  onClose,
  onDeleted,
}: {
  item: MediaItemDto;
  onClose: () => void;
  onDeleted: (id: string) => void;
}): React.ReactElement {
  const formId = useId();
  const [title, setTitle] = useState(item.title);
  const [caption, setCaption] = useState(item.caption);
  const [locationTag, setLocationTag] = useState<LocationTag>(item.locationTag);
  const [takenOn, setTakenOn] = useState(item.takenAt.slice(0, 10));
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isPending, startTransition] = useTransition();

  function save(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    startTransition(async () => {
      const result = await updateMediaItem({
        id: item.id,
        title,
        caption,
        locationTag,
        takenAt: `${takenOn}${item.takenAt.slice(10)}`,
      });
      if (result.ok) onClose();
      else {
        setError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
      }
    });
  }

  function remove(): void {
    startTransition(async () => {
      const result = await deleteMediaItem({ id: item.id });
      if (result.ok) {
        setIsConfirming(false);
        onDeleted(item.id);
      } else setError(result.error);
    });
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-4" noValidate>
      <Field label="Title" htmlFor={`${formId}-title`} error={fieldErrors.title}>
        <Input
          id={`${formId}-title`}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          aria-invalid={Boolean(fieldErrors.title)}
          aria-describedby={describedBy(`${formId}-title`, fieldErrors.title)}
        />
      </Field>
      <Field
        label="Caption"
        htmlFor={`${formId}-caption`}
        hint="Used as the photo's alt text"
        error={fieldErrors.caption}
      >
        <Textarea
          id={`${formId}-caption`}
          rows={3}
          value={caption}
          onChange={(event) => setCaption(event.target.value)}
          aria-describedby={describedBy(
            `${formId}-caption`,
            fieldErrors.caption,
            "Used as the photo's alt text",
          )}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Location" htmlFor={`${formId}-tag`}>
          <Select
            id={`${formId}-tag`}
            value={locationTag}
            onChange={(event) => setLocationTag(event.target.value as LocationTag)}
          >
            {LOCATION_TAGS.map((tag) => (
              <option key={tag} value={tag}>
                {LOCATION_LABELS[tag]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Taken on" htmlFor={`${formId}-date`} error={fieldErrors.takenAt}>
          <Input
            id={`${formId}-date`}
            type="date"
            value={takenOn}
            onChange={(event) => setTakenOn(event.target.value)}
          />
        </Field>
      </div>
      {error ? (
        <p role="alert" className="text-footnote text-accent-text">
          {error}
        </p>
      ) : null}
      <div className="flex items-center justify-between gap-2">
        <Button variant="destructive" onClick={() => setIsConfirming(true)} disabled={isPending}>
          Delete
        </Button>
        <div className="flex gap-2">
          <Button variant="gray" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="filled" disabled={isPending}>
            {isPending ? "Saving" : "Save"}
          </Button>
        </div>
      </div>
      <ConfirmDialog
        isOpen={isConfirming}
        title="Delete this photo?"
        description="The file is removed from storage as well."
        confirmLabel="Delete photo"
        isPending={isPending}
        error={null}
        onConfirm={remove}
        onClose={() => setIsConfirming(false)}
      />
    </form>
  );
}
