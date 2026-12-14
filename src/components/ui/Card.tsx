import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

type CardProps = ComponentProps<"section"> & { padded?: boolean };

/** Elevated rounded container. Inner content uses rounded-small so radii stay concentric. */
export function Card({ className, padded = true, ...props }: CardProps): React.ReactElement {
  return (
    <section
      className={cn("rounded-panel bg-surface", padded && "p-4 md:p-5", className)}
      {...props}
    />
  );
}

type CardHeaderProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  titleId?: string;
};

export function CardHeader({
  title,
  description,
  action,
  titleId,
}: CardHeaderProps): React.ReactElement {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 id={titleId} className="text-headline text-label">
          {title}
        </h2>
        {description ? <p className="text-footnote text-label-secondary">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
