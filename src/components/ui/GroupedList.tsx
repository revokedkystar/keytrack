import { ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { ICON_PROPS } from "@/components/ui/icon";

type GroupedListProps = {
  header?: string;
  footer?: string;
  children: ReactNode;
  className?: string;
};

/** iOS inset grouped list: rounded container, hairline dividers inset from the leading edge. */
export function GroupedList({
  header,
  footer,
  children,
  className,
}: GroupedListProps): React.ReactElement {
  return (
    <section className={cn("flex flex-col gap-1.5", className)}>
      {header ? (
        <h2 className="px-4 text-footnote font-medium tracking-wide text-label-secondary uppercase">
          {header}
        </h2>
      ) : null}
      <ul className="overflow-hidden rounded-card bg-surface">{children}</ul>
      {footer ? <p className="px-4 text-footnote text-label-secondary">{footer}</p> : null}
    </section>
  );
}

type ListRowProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
  href?: string;
  onClick?: () => void;
  /** Runs when a link row starts navigating, e.g. to close the sheet it sits in. */
  onNavigate?: () => void;
  isSelected?: boolean;
  ariaLabel?: string;
};

const ROW_INNER =
  "relative flex min-h-11 w-full items-center gap-3 py-2.5 pr-3 pl-4 text-left after:absolute after:right-0 after:bottom-0 after:left-4 after:h-px after:origin-bottom after:scale-y-50 after:bg-separator group-last/row:after:hidden";

export function ListRow({
  title,
  subtitle,
  leading,
  trailing,
  href,
  onClick,
  onNavigate,
  isSelected,
  ariaLabel,
}: ListRowProps): React.ReactElement {
  const body = (
    <>
      {leading ? (
        <span className="flex shrink-0 items-center text-label-secondary">{leading}</span>
      ) : null}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-body text-label">{title}</span>
        {subtitle ? (
          <span className="truncate text-footnote text-label-secondary">{subtitle}</span>
        ) : null}
      </span>
      {trailing ? (
        <span className="flex shrink-0 items-center gap-2 text-subheadline text-label-secondary tabular-nums">
          {trailing}
        </span>
      ) : null}
      {href || onClick ? (
        <ChevronRight {...ICON_PROPS} className="shrink-0 text-label-tertiary" aria-hidden />
      ) : null}
    </>
  );

  const interactive = cn(
    ROW_INNER,
    "press transition-colors hover:bg-fill",
    isSelected && "bg-accent-tint",
  );

  return (
    <li className="group/row">
      {href ? (
        <Link
          href={href}
          className={interactive}
          aria-label={ariaLabel}
          aria-current={isSelected ? "page" : undefined}
          onNavigate={onNavigate}
        >
          {body}
        </Link>
      ) : onClick ? (
        <button type="button" onClick={onClick} className={interactive} aria-label={ariaLabel}>
          {body}
        </button>
      ) : (
        <div className={ROW_INNER}>{body}</div>
      )}
    </li>
  );
}
