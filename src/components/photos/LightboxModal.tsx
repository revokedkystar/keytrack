"use client";

import { ChevronLeft, ChevronRight, Pencil, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { formatDate, LOCATION_LABELS } from "@/lib/format";
import type { MediaItemDto } from "@/lib/db/queries/photos";
import { Button } from "@/components/ui/Button";
import { ICON_PROPS } from "@/components/ui/icon";
import { isSvg } from "@/components/photos/PhotoGrid";

type LightboxModalProps = {
  items: MediaItemDto[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
  onEdit: (item: MediaItemDto) => void;
};

const SWIPE_DISTANCE_PX = 60;
const MAX_ZOOM = 4;

type Gesture = {
  pointers: Map<number, { x: number; y: number }>;
  startX: number;
  startDistance: number;
  startZoom: number;
};

/**
 * Full-screen dark viewer. Arrows and Esc on keyboards; swipe, pinch and double-tap on touch.
 * Always dark, whatever the app theme, so photos read correctly.
 */
export function LightboxModal({
  items,
  index,
  onIndexChange,
  onClose,
  onEdit,
}: LightboxModalProps): React.ReactElement | null {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const gesture = useRef<Gesture>({
    pointers: new Map(),
    startX: 0,
    startDistance: 0,
    startZoom: 1,
  });
  const [zoom, setZoom] = useState({ scale: 1, originX: 50, originY: 50, forIndex: index });
  const item = items[index];
  // Zoom resets whenever the photo changes, without an effect.
  const scale = zoom.forIndex === index ? zoom.scale : 1;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  if (!item) return null;

  const hasPrevious = index > 0;
  const hasNext = index < items.length - 1;
  const go = (next: number): void => {
    if (next >= 0 && next < items.length) onIndexChange(next);
  };

  function handleKeyDown(event: React.KeyboardEvent<HTMLDialogElement>): void {
    if (event.key === "ArrowLeft") go(index - 1);
    else if (event.key === "ArrowRight") go(index + 1);
  }

  function toggleZoom(event: React.MouseEvent<HTMLDivElement>): void {
    const rect = event.currentTarget.getBoundingClientRect();
    const originX = ((event.clientX - rect.left) / rect.width) * 100;
    const originY = ((event.clientY - rect.top) / rect.height) * 100;
    setZoom({ scale: scale > 1 ? 1 : 2.5, originX, originY, forIndex: index });
  }

  function distance(): number {
    const [a, b] = [...gesture.current.pointers.values()];
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>): void {
    const state = gesture.current;
    state.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (state.pointers.size === 1) state.startX = event.clientX;
    if (state.pointers.size === 2) {
      state.startDistance = distance();
      state.startZoom = scale;
    }
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>): void {
    const state = gesture.current;
    if (!state.pointers.has(event.pointerId)) return;
    state.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (state.pointers.size === 2 && state.startDistance > 0) {
      const next = Math.min(
        MAX_ZOOM,
        Math.max(1, (state.startZoom * distance()) / state.startDistance),
      );
      setZoom((current) => ({ ...current, scale: next, forIndex: index }));
    }
  }

  function onPointerUp(event: React.PointerEvent<HTMLDivElement>): void {
    const state = gesture.current;
    const wasSingle = state.pointers.size === 1;
    state.pointers.delete(event.pointerId);
    if (!wasSingle || scale > 1) return;
    const delta = event.clientX - state.startX;
    if (delta > SWIPE_DISTANCE_PX) go(index - 1);
    else if (delta < -SWIPE_DISTANCE_PX) go(index + 1);
  }

  return (
    <dialog
      ref={dialogRef}
      data-theme="dark"
      aria-label={`${item.title}, photo ${index + 1} of ${items.length}`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={handleKeyDown}
      className="fixed inset-0 m-0 flex h-dvh max-h-none w-screen max-w-none flex-col bg-lightbox text-label backdrop:bg-lightbox"
    >
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-2 material pt-safe px-safe">
        <div className="flex h-toolbar items-center gap-1">
          <Button
            variant="plain"
            size="icon"
            onClick={onClose}
            aria-label="Close"
            className="text-label"
          >
            <X {...ICON_PROPS} aria-hidden />
          </Button>
          <p className="text-subheadline text-label-secondary tabular-nums">
            {index + 1} of {items.length}
          </p>
        </div>
        <Button
          variant="plain"
          size="small"
          onClick={() => onEdit(item)}
          icon={<Pencil {...ICON_PROPS} size={16} aria-hidden />}
        >
          Edit
        </Button>
      </div>

      <div
        className="relative flex-1 touch-none overflow-hidden select-none"
        onDoubleClick={toggleZoom}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <div
          className="absolute inset-0 transition-transform duration-base"
          style={{
            transform: `scale(${scale})`,
            transformOrigin: `${zoom.originX}% ${zoom.originY}%`,
          }}
        >
          <Image
            key={item.id}
            src={item.publicUrl}
            alt={item.caption || item.title}
            fill
            sizes="100vw"
            priority
            className="object-contain"
            unoptimized={isSvg(item.publicUrl)}
            draggable={false}
          />
        </div>

        <div className="pointer-events-none absolute inset-y-0 right-0 left-0 hidden items-center justify-between px-4 md:flex">
          <Button
            variant="gray"
            size="icon"
            className="pointer-events-auto"
            onClick={() => go(index - 1)}
            disabled={!hasPrevious}
            aria-label="Previous photo"
          >
            <ChevronLeft {...ICON_PROPS} aria-hidden />
          </Button>
          <Button
            variant="gray"
            size="icon"
            className="pointer-events-auto"
            onClick={() => go(index + 1)}
            disabled={!hasNext}
            aria-label="Next photo"
          >
            <ChevronRight {...ICON_PROPS} aria-hidden />
          </Button>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 material pt-3 px-safe pb-[max(12px,env(safe-area-inset-bottom))]">
        <p className="text-headline text-label">{item.title}</p>
        {item.caption ? (
          <p className="text-subheadline text-label-secondary">{item.caption}</p>
        ) : null}
        <p className="mt-1 text-footnote text-label-secondary tabular-nums">
          {LOCATION_LABELS[item.locationTag]} · {formatDate(item.takenAt, "long")}
        </p>
      </div>
    </dialog>
  );
}
