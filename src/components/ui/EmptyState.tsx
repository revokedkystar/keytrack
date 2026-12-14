import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
};

/** States what the module is for and offers one clear action (CLAUDE.md copy rules). */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps): React.ReactElement {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-panel bg-surface px-6 py-12 text-center",
        className,
      )}
    >
      <Icon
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
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
