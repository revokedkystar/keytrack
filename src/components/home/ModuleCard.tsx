import { ChevronRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ICON_PROPS } from "@/components/ui/icon";

type ModuleCardProps = {
  href: string;
  icon: LucideIcon;
  title: string;
  metric: string;
  metricLabel: string;
  children?: ReactNode;
};

/** Quick-access tile on Home: one headline number, one line of context, one tap target. */
export function ModuleCard({
  href,
  icon: Icon,
  title,
  metric,
  metricLabel,
  children,
}: ModuleCardProps): React.ReactElement {
  return (
    <Link
      href={href}
      className="group flex min-h-40 press flex-col justify-between gap-4 rounded-panel bg-surface p-4 transition-colors hover:bg-elevated md:p-5"
    >
      <span className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-subheadline font-semibold text-label">
          <Icon {...ICON_PROPS} className="text-accent" aria-hidden />
          {title}
        </span>
        <ChevronRight
          {...ICON_PROPS}
          className="text-label-tertiary transition-transform group-hover:translate-x-0.5"
          aria-hidden
        />
      </span>
      <span className="flex flex-col gap-1">
        <span className="flex items-baseline gap-1.5 tabular-nums">
          <span className="text-metric text-label">{metric}</span>
          <span className="text-subheadline text-label-secondary">{metricLabel}</span>
        </span>
        {children ? <span className="text-footnote text-label-secondary">{children}</span> : null}
      </span>
    </Link>
  );
}
