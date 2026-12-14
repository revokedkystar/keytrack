"use client";

import { ChevronLeft, Pin, PinOff, Trash, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { deleteDiaryEntry, togglePinDiaryEntry, updateDiaryEntry } from "@/actions/diary.actions";
import { formatDate } from "@/lib/format";
import type { DiaryEntryDto } from "@/lib/db/queries/diary";
import {
  draftKey,
  isSameContent,
  parseDraft,
  parseTagInput,
  serialiseDraft,
  shouldOfferRestore,
  type DiaryDraft,
} from "@/components/diary/diary-draft";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ICON_PROPS, ICON_PROPS_SMALL } from "@/components/ui/icon";
import { Markdown } from "@/components/ui/Markdown";
import { SegmentedControl } from "@/components/ui/SegmentedControl";

type SaveStatus = "saved" | "draft" | "saving" | "error";
type Content = Pick<DiaryDraft, "title" | "entryDate" | "contentMd" | "tags">;

const COMMIT_DELAY_MS = 3000;

function subscribeToStorage(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

/**
 * Apple Notes style editor. Every keystroke is kept in localStorage; the server copy is updated
 * after a pause, on blur and on Cmd+S, and the local draft is cleared once the server has it.
 */
export function DiaryEditor({ entry }: { entry: DiaryEntryDto }): React.ReactElement {
  const router = useRouter();
  const ids = { title: useId(), date: useId(), tags: useId(), body: useId() };
  const key = draftKey(entry.id);

  const [content, setContent] = useState<Content>({
    title: entry.title,
    entryDate: entry.entryDate,
    contentMd: entry.contentMd,
    tags: entry.tags,
  });
  const [tagInput, setTagInput] = useState("");
  const [isPinned, setIsPinned] = useState(entry.isPinned);
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [error, setError] = useState<string | null>(null);
  const [hasEdited, setHasEdited] = useState(false);
  const [isRestoreDismissed, setIsRestoreDismissed] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isPending, startTransition] = useTransition();

  const savedRef = useRef<Content>({ ...content });
  const latestRef = useRef<Content>(content);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const rawDraft = useSyncExternalStore(
    subscribeToStorage,
    () => window.localStorage.getItem(key),
    () => null,
  );
  const storedDraft = parseDraft(rawDraft);
  const canRestore = !hasEdited && !isRestoreDismissed && shouldOfferRestore(storedDraft, entry);

  useEffect(() => () => clearTimeout(timer.current), []);

  function commit(): void {
    clearTimeout(timer.current);
    const snapshot = latestRef.current;
    if (isSameContent(snapshot, savedRef.current)) return;
    setStatus("saving");
    startTransition(async () => {
      const result = await updateDiaryEntry({ id: entry.id, ...snapshot, isPinned });
      if (result.ok) {
        savedRef.current = snapshot;
        if (isSameContent(latestRef.current, snapshot)) {
          window.localStorage.removeItem(key);
          setStatus("saved");
        }
        setError(null);
      } else {
        setStatus("error");
        setError(result.error);
      }
    });
  }

  function change(next: Partial<Content>): void {
    const updated = { ...latestRef.current, ...next };
    latestRef.current = updated;
    setContent(updated);
    setHasEdited(true);
    setStatus("draft");
    window.localStorage.setItem(
      key,
      serialiseDraft({ ...updated, savedAt: new Date().toISOString() }),
    );
    clearTimeout(timer.current);
    timer.current = setTimeout(commit, COMMIT_DELAY_MS);
  }

  function addTags(raw: string): void {
    const additions = parseTagInput(raw).filter((tag) => !latestRef.current.tags.includes(tag));
    if (additions.length > 0) change({ tags: [...latestRef.current.tags, ...additions] });
    setTagInput("");
  }

  function restoreDraft(): void {
    if (!storedDraft) return;
    change({
      title: storedDraft.title,
      entryDate: storedDraft.entryDate,
      contentMd: storedDraft.contentMd,
      tags: storedDraft.tags,
    });
  }

  function discardDraft(): void {
    window.localStorage.removeItem(key);
    setIsRestoreDismissed(true);
  }

  function togglePin(): void {
    startTransition(async () => {
      const result = await togglePinDiaryEntry({ id: entry.id });
      if (result.ok) setIsPinned(result.data.isPinned);
      else setError(result.error);
    });
  }

  function remove(): void {
    startTransition(async () => {
      const result = await deleteDiaryEntry({ id: entry.id });
      if (result.ok) {
        window.localStorage.removeItem(key);
        router.replace("/diary");
      } else {
        setError(result.error);
        setIsConfirmingDelete(false);
      }
    });
  }

  const statusText: Record<SaveStatus, string> = {
    saved: "Saved",
    draft: "Draft saved on this device",
    saving: "Saving",
    error: "Not saved",
  };

  return (
    <article
      aria-label="Diary entry"
      className="flex min-h-[70dvh] flex-col gap-4 rounded-panel bg-surface p-4 md:p-6"
      onKeyDown={(event) => {
        if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
          event.preventDefault();
          commit();
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) commit();
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <Link
          href="/diary"
          className="-ml-2 flex h-11 press items-center gap-0.5 rounded-control pr-2 text-body text-accent-text md:hidden"
        >
          <ChevronLeft {...ICON_PROPS} aria-hidden />
          Diary
        </Link>
        <p
          className="text-footnote text-label-secondary tabular-nums"
          role="status"
          aria-live="polite"
        >
          {statusText[status]}
        </p>
        <div className="ml-auto flex items-center gap-1">
          <Button
            variant="plain"
            size="icon"
            onClick={togglePin}
            disabled={isPending}
            aria-pressed={isPinned}
            aria-label={isPinned ? "Unpin entry" : "Pin entry"}
          >
            {isPinned ? (
              <PinOff {...ICON_PROPS} aria-hidden />
            ) : (
              <Pin {...ICON_PROPS} aria-hidden />
            )}
          </Button>
          <Button
            variant="plain"
            size="icon"
            onClick={() => setIsConfirmingDelete(true)}
            disabled={isPending}
            aria-label="Delete entry"
          >
            <Trash {...ICON_PROPS} aria-hidden />
          </Button>
        </div>
      </div>

      {canRestore && storedDraft ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-small bg-accent-tint px-3 py-2"
        >
          <p className="text-footnote text-label">
            Unsaved changes from {formatDate(storedDraft.savedAt, "medium")} are on this device.
          </p>
          <div className="flex gap-2">
            <Button variant="plain" size="small" onClick={discardDraft}>
              Discard
            </Button>
            <Button variant="tinted" size="small" onClick={restoreDraft}>
              Restore
            </Button>
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-1">
        <label htmlFor={ids.title} className="sr-only">
          Title
        </label>
        <input
          id={ids.title}
          value={content.title}
          onChange={(event) => change({ title: event.target.value })}
          placeholder="Title"
          className="w-full bg-transparent text-title text-label placeholder:text-label-tertiary focus-visible:outline-offset-4"
        />
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <label htmlFor={ids.date} className="sr-only">
            Date
          </label>
          <input
            id={ids.date}
            type="date"
            value={content.entryDate}
            onChange={(event) => change({ entryDate: event.target.value })}
            className="h-8 rounded-lg bg-fill px-2 text-footnote text-label-secondary tabular-nums"
          />
          <ul aria-label="Tags" className="flex flex-wrap gap-1.5">
            {content.tags.map((tag) => (
              <li key={tag}>
                <button
                  type="button"
                  onClick={() =>
                    change({ tags: content.tags.filter((existing) => existing !== tag) })
                  }
                  className="inline-flex h-8 press items-center gap-1 rounded-md bg-fill px-2 text-caption font-medium text-label-secondary hover:bg-fill-strong"
                  aria-label={`Remove tag ${tag}`}
                >
                  {tag}
                  <X {...ICON_PROPS_SMALL} size={12} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
          <label htmlFor={ids.tags} className="sr-only">
            Add tags
          </label>
          <input
            id={ids.tags}
            value={tagInput}
            onChange={(event) => setTagInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === ",") {
                event.preventDefault();
                addTags(tagInput);
              }
            }}
            onBlur={() => addTags(tagInput)}
            placeholder="Add tag"
            className="h-8 w-28 rounded-lg bg-transparent px-1 text-footnote text-label placeholder:text-label-tertiary"
          />
        </div>
      </div>

      <SegmentedControl
        label="Editor mode"
        className="self-start"
        value={mode}
        onChange={setMode}
        options={[
          { value: "write", label: "Write" },
          { value: "preview", label: "Preview" },
        ]}
      />

      {mode === "write" ? (
        <>
          <label htmlFor={ids.body} className="sr-only">
            Entry
          </label>
          <textarea
            id={ids.body}
            value={content.contentMd}
            onChange={(event) => change({ contentMd: event.target.value })}
            placeholder="Write freely. Markdown works: ## headings, - lists, **bold**."
            className="min-h-[50dvh] w-full flex-1 resize-none bg-transparent font-mono text-body leading-relaxed text-label placeholder:text-label-tertiary focus-visible:outline-offset-4"
          />
        </>
      ) : (
        <div className="min-h-[50dvh]">
          {content.contentMd.trim() ? (
            <Markdown source={content.contentMd} />
          ) : (
            <p className="text-subheadline text-label-secondary">Nothing to preview yet.</p>
          )}
        </div>
      )}

      {error ? (
        <p role="alert" className="text-footnote text-accent-text">
          {error}
        </p>
      ) : null}

      <ConfirmDialog
        isOpen={isConfirmingDelete}
        title="Delete this entry?"
        description={content.title}
        confirmLabel="Delete entry"
        isPending={isPending}
        onConfirm={remove}
        onClose={() => setIsConfirmingDelete(false)}
      />
    </article>
  );
}
