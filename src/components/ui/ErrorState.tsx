"use client";

import { CircleExclamationPoint } from "lucide-react";
import { Button } from "@/components/ui/Button";

type ErrorStateProps = {
  title: string;
  description: string;
  retry: () => void;
};

/** Body of every error.tsx: says what happened and what to do next. No raw error text is shown. */
export function ErrorState({ title, description, retry }: ErrorStateProps): React.ReactElement {
  return (
    <div
      role="alert"
      className="mt-8 flex flex-col items-center gap-3 rounded-panel bg-surface px-6 py-12 text-center"
    >
      <CircleExclamationPoint
        size={40}
        strokeWidth={1.25}
        absoluteStrokeWidth
        className="text-label-tertiary"
        aria-hidden
      />
      <div className="flex max-w-sm flex-col gap-1">
        <h2 className="text-headline text-label">{title}</h2>
        <p className="text-subheadline text-label-secondary">{description}</p>
      </div>
      <Button variant="tinted" onClick={retry} className="mt-2">
        Try again
      </Button>
    </div>
  );
}
