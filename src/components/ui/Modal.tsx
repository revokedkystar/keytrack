"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Button } from "@/components/ui/Button";
import { ICON_PROPS } from "@/components/ui/icon";

type ModalProps = {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "regular" | "wide";
};

const DISMISS_DISTANCE_PX = 96;

/**
 * Native <dialog> (focus trap, Esc, top layer for free). Centred panel with a blurred backdrop on
 * desktop; a bottom sheet with grabber and swipe-to-dismiss under 768px.
 */
export function Modal({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  size = "regular",
}: ModalProps): React.ReactElement {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dragStartY = useRef<number | null>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>): void {
    dragStartY.current = event.clientY;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>): void {
    const dialog = dialogRef.current;
    if (dragStartY.current === null || !dialog) return;
    const delta = Math.max(0, event.clientY - dragStartY.current);
    dialog.style.transform = `translateY(${delta}px)`;
    dialog.style.transition = "none";
  }

  function handlePointerUp(event: React.PointerEvent<HTMLDivElement>): void {
    const dialog = dialogRef.current;
    if (dragStartY.current === null || !dialog) return;
    const delta = event.clientY - dragStartY.current;
    dragStartY.current = null;
    dialog.style.transition = "";
    dialog.style.transform = "";
    if (delta > DISMISS_DISTANCE_PX) onClose();
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={cn(
        "material-thick text-label shadow-floating",
        "fixed inset-x-0 top-auto bottom-0 m-0 hidden max-h-[92dvh] w-full max-w-none flex-col rounded-t-sheet pb-safe",
        "open:flex md:inset-0 md:m-auto md:h-fit md:max-h-[85dvh] md:rounded-panel md:pb-0",
        size === "wide" ? "md:max-w-2xl" : "md:max-w-lg",
        "translate-y-0 opacity-100 transition-[opacity,transform,display,overlay] transition-discrete duration-base",
        "starting:open:translate-y-8 starting:open:opacity-0",
        "backdrop:bg-scrim backdrop:backdrop-blur-sm",
      )}
    >
      <div
        className="flex touch-none justify-center pt-2 pb-1 md:hidden"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <span aria-hidden className="h-[5px] w-9 rounded-full bg-fill-strong" />
      </div>
      <header className="flex items-start justify-between gap-3 px-4 pt-2 pb-3 md:px-5 md:pt-5">
        <div className="min-w-0">
          <h2 id={titleId} className="text-headline text-label">
            {title}
          </h2>
          {description ? (
            <p id={descriptionId} className="text-footnote text-label-secondary">
              {description}
            </p>
          ) : null}
        </div>
        <Button variant="gray" size="icon" onClick={onClose} aria-label="Close">
          <X {...ICON_PROPS} size={16} aria-hidden />
        </Button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-4 md:px-5">
        {children}
      </div>
      {footer ? (
        <footer className="flex justify-end gap-2 px-4 py-3 hairline-t md:px-5">{footer}</footer>
      ) : null}
    </dialog>
  );
}
