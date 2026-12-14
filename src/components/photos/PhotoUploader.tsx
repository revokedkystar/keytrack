"use client";

import { Camera, CloudUpload, ImagePlus } from "lucide-react";
import { useId, useRef, useState, useTransition } from "react";
import { registerMediaItem } from "@/actions/photo.actions";
import { LOCATION_LABELS } from "@/lib/format";
import { PHOTO_MIME_EXTENSIONS } from "@/lib/storage-keys";
import {
  preflightError,
  readImageSize,
  titleFromFileName,
  uploadToStorage,
} from "@/lib/upload-client";
import { LOCATION_TAGS, type LocationTag } from "@/lib/validators";
import { Button } from "@/components/ui/Button";
import { Field, Select, Textarea } from "@/components/ui/Field";
import { ICON_PROPS } from "@/components/ui/icon";
import { Modal } from "@/components/ui/Modal";

type QueueStatus = "ready" | "uploading" | "done" | "failed";
type QueueItem = { id: string; file: File; status: QueueStatus; progress: number; error?: string };

const ACCEPT = Object.keys(PHOTO_MIME_EXTENSIONS).join(",");
const PARALLEL_UPLOADS = 3;

/**
 * Pick or drop files, choose where they were taken, upload straight to storage, then register
 * metadata with registerMediaItem. Each file reports its own progress and error.
 */
export function PhotoUploader(): React.ReactElement {
  const fieldId = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [locationTag, setLocationTag] = useState<LocationTag>("lab");
  const [caption, setCaption] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [isPending, startTransition] = useTransition();

  const hasWork = queue.some((item) => item.status === "ready" || item.status === "failed");
  const isFinished = queue.length > 0 && queue.every((item) => item.status === "done");

  function addFiles(files: FileList | null): void {
    if (!files) return;
    const added = Array.from(files).map((file) => {
      const error = preflightError("photos", file);
      return {
        id: crypto.randomUUID(),
        file,
        status: error ? ("failed" as const) : ("ready" as const),
        progress: 0,
        error: error ?? undefined,
      };
    });
    setQueue((current) => [...current, ...added]);
  }

  function patch(id: string, update: Partial<QueueItem>): void {
    setQueue((current) => current.map((item) => (item.id === id ? { ...item, ...update } : item)));
  }

  async function uploadOne(item: QueueItem): Promise<void> {
    if (preflightError("photos", item.file)) return;
    patch(item.id, { status: "uploading", progress: 0, error: undefined });
    const stored = await uploadToStorage("photos", item.file, (ratio) =>
      patch(item.id, { progress: ratio }),
    );
    if (!stored.ok) {
      patch(item.id, { status: "failed", error: stored.error });
      return;
    }
    const size = await readImageSize(item.file);
    const result = await registerMediaItem({
      storageKey: stored.key,
      title: titleFromFileName(item.file.name),
      caption,
      locationTag,
      mediaType: item.file.type.startsWith("video/") ? "video" : "image",
      // File timestamps stand in for EXIF capture time; editable afterwards.
      takenAt: new Date(item.file.lastModified || Date.now()).toISOString(),
      ...(size ?? {}),
    });
    patch(
      item.id,
      result.ok ? { status: "done", progress: 1 } : { status: "failed", error: result.error },
    );
  }

  function startUpload(): void {
    const pending = queue.filter((item) => item.status === "ready" || item.status === "failed");
    startTransition(async () => {
      for (let index = 0; index < pending.length; index += PARALLEL_UPLOADS) {
        await Promise.all(pending.slice(index, index + PARALLEL_UPLOADS).map(uploadOne));
      }
    });
  }

  function close(): void {
    if (isPending) return;
    setIsOpen(false);
    setQueue([]);
    setCaption("");
  }

  return (
    <>
      <Button
        variant="filled"
        icon={<ImagePlus {...ICON_PROPS} aria-hidden />}
        onClick={() => setIsOpen(true)}
      >
        Upload photos
      </Button>
      <Modal
        isOpen={isOpen}
        onClose={close}
        title="Upload photos"
        description="Lab, workshop and shop snaps. Files go straight to storage."
        footer={
          isFinished ? (
            <Button variant="filled" onClick={close}>
              Done
            </Button>
          ) : (
            <>
              <Button variant="gray" onClick={close} disabled={isPending}>
                Cancel
              </Button>
              <Button variant="filled" onClick={startUpload} disabled={!hasWork || isPending}>
                {isPending
                  ? "Uploading"
                  : `Upload ${queue.filter((item) => item.status !== "done").length || ""}`.trim()}
              </Button>
            </>
          )
        }
      >
        <div className="flex flex-col gap-4">
          <div
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragging(false);
              addFiles(event.dataTransfer.files);
            }}
            className={
              isDragging
                ? "flex flex-col items-center gap-3 rounded-card bg-accent-tint px-4 py-8 text-center"
                : "flex flex-col items-center gap-3 rounded-card bg-fill px-4 py-8 text-center"
            }
          >
            <CloudUpload
              size={32}
              strokeWidth={1.25}
              absoluteStrokeWidth
              className="text-label-secondary"
              aria-hidden
            />
            <p className="text-subheadline text-label-secondary">
              Drag photos here, or choose files.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button
                variant="tinted"
                onClick={() => fileInput.current?.click()}
                disabled={isPending}
              >
                Choose files
              </Button>
              <Button
                variant="gray"
                className="md:hidden"
                icon={<Camera {...ICON_PROPS} aria-hidden />}
                onClick={() => cameraInput.current?.click()}
                disabled={isPending}
              >
                Take photo
              </Button>
            </div>
            <input
              ref={fileInput}
              type="file"
              accept={ACCEPT}
              multiple
              className="sr-only"
              aria-label="Choose photos"
              data-testid="photo-file-input"
              onChange={(event) => {
                addFiles(event.target.files);
                event.target.value = "";
              }}
            />
            <input
              ref={cameraInput}
              type="file"
              accept="image/*"
              capture="environment"
              className="sr-only"
              aria-label="Take a photo"
              tabIndex={-1}
              onChange={(event) => {
                addFiles(event.target.files);
                event.target.value = "";
              }}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Location" htmlFor={`${fieldId}-tag`}>
              <Select
                id={`${fieldId}-tag`}
                value={locationTag}
                onChange={(event) => setLocationTag(event.target.value as LocationTag)}
                disabled={isPending}
              >
                {LOCATION_TAGS.map((tag) => (
                  <option key={tag} value={tag}>
                    {LOCATION_LABELS[tag]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field
              label="Caption"
              htmlFor={`${fieldId}-caption`}
              hint="Applied to every photo in this batch"
              className="sm:col-span-2"
            >
              <Textarea
                id={`${fieldId}-caption`}
                rows={2}
                value={caption}
                onChange={(event) => setCaption(event.target.value)}
                disabled={isPending}
                className="min-h-16"
              />
            </Field>
          </div>

          {queue.length > 0 ? (
            <ul
              aria-label="Files to upload"
              className="flex flex-col overflow-hidden rounded-card bg-surface"
            >
              {queue.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-1.5 px-3 py-2.5 hairline-b last:shadow-none"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="truncate text-subheadline text-label">{item.file.name}</span>
                    <span
                      className="shrink-0 text-footnote text-label-secondary tabular-nums"
                      role="status"
                    >
                      {item.status === "uploading"
                        ? `${Math.round(item.progress * 100)}%`
                        : item.status === "done"
                          ? "Uploaded"
                          : item.status === "failed"
                            ? "Not uploaded"
                            : "Ready"}
                    </span>
                  </div>
                  <progress
                    value={item.progress}
                    max={1}
                    aria-label={`${item.file.name} upload progress`}
                    className="h-1 w-full overflow-hidden rounded-sm [&::-moz-progress-bar]:bg-accent [&::-webkit-progress-bar]:bg-fill [&::-webkit-progress-value]:bg-accent"
                  />
                  {item.error ? (
                    <p className="text-footnote text-accent-text">{item.error}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Modal>
    </>
  );
}
