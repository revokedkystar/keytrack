"use client";

import { CloudUpload } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { cn } from "@/lib/cn";
import type { Result } from "@/lib/result";
import type { UploadNamespace } from "@/lib/storage-keys";
import { uploadToStorage } from "@/lib/upload-client";
import { Button } from "@/components/ui/Button";

type Progress = { name: string; ratio: number; error?: string };

type FileDropzoneProps = {
  namespace: Exclude<UploadNamespace, "photos">;
  /** Server Action that records the uploaded file against its parent record. */
  attach: (input: unknown) => Promise<Result<{ id: string }>>;
  /** Fields that tie the file to its parent, e.g. { projectId } or { itemId }. */
  target: Record<string, string>;
  hint: string;
  inputLabel: string;
  /** Limits the picker, e.g. "image/*". The server still checks every type. */
  accept?: string;
  /** Adds a Take photo button that opens the rear camera on phones. */
  allowCamera?: boolean;
  buttonLabel?: string;
};

/** Drop or pick files. Each one goes straight to storage with a presigned URL, then is attached. */
export function FileDropzone({
  namespace,
  attach,
  target,
  hint,
  inputLabel,
  accept,
  allowCamera = false,
  buttonLabel = "Add files",
}: FileDropzoneProps): React.ReactElement {
  const input = useRef<HTMLInputElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [progress, setProgress] = useState<Progress[]>([]);
  const [isPending, startTransition] = useTransition();

  function upload(files: FileList | null): void {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    setProgress(list.map((file) => ({ name: file.name, ratio: 0 })));
    startTransition(async () => {
      for (const [index, file] of list.entries()) {
        const setItem = (update: Partial<Progress>): void =>
          setProgress((current) =>
            current.map((item, position) => (position === index ? { ...item, ...update } : item)),
          );
        const stored = await uploadToStorage(namespace, file, (ratio) => setItem({ ratio }));
        if (!stored.ok) {
          setItem({ error: stored.error });
          continue;
        }
        const result = await attach({
          ...target,
          storageKey: stored.key,
          fileName: file.name.slice(0, 255),
          fileSizeBytes: file.size,
          mimeType: file.type || "application/octet-stream",
        });
        if (!result.ok) setItem({ error: result.error });
      }
      setProgress((current) => current.filter((item) => item.error));
    });
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setIsDragging(false);
        upload(event.dataTransfer.files);
      }}
      className={cn(
        "flex flex-col items-center gap-2 rounded-card px-4 py-6 text-center transition-colors",
        isDragging ? "bg-accent-tint" : "bg-fill",
      )}
    >
      <CloudUpload
        size={28}
        strokeWidth={1.25}
        absoluteStrokeWidth
        className="text-label-secondary"
        aria-hidden
      />
      <p className="text-subheadline text-label-secondary">{hint}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button
          variant="tinted"
          size="small"
          onClick={() => input.current?.click()}
          disabled={isPending}
        >
          {isPending ? "Uploading" : buttonLabel}
        </Button>
        {allowCamera ? (
          <Button
            variant="gray"
            size="small"
            className="md:hidden"
            onClick={() => camera.current?.click()}
            disabled={isPending}
          >
            Take photo
          </Button>
        ) : null}
      </div>
      {allowCamera ? (
        <input
          ref={camera}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          tabIndex={-1}
          aria-label="Take a photo"
          onChange={(event) => {
            upload(event.target.files);
            event.target.value = "";
          }}
        />
      ) : null}
      <input
        ref={input}
        type="file"
        multiple
        accept={accept}
        className="sr-only"
        aria-label={inputLabel}
        onChange={(event) => {
          upload(event.target.files);
          event.target.value = "";
        }}
      />
      {progress.length > 0 ? (
        <ul className="mt-2 flex w-full flex-col gap-1 text-left" aria-label="Upload progress">
          {progress.map((item) => (
            <li key={item.name} className="text-footnote tabular-nums">
              <span className="text-label">{item.name}</span>{" "}
              <span
                className={item.error ? "text-accent-text" : "text-label-secondary"}
                role="status"
              >
                {item.error ?? `${Math.round(item.ratio * 100)}%`}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
