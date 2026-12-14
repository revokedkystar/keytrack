import Link from "next/link";
import { cn } from "@/lib/cn";
import { SEGMENT_ITEM, SEGMENT_SELECTED, SEGMENT_TRACK } from "@/components/ui/segment-styles";

export type SegmentLink = { href: string; label: string; isSelected: boolean };

type SegmentedNavProps = {
  label: string;
  items: readonly SegmentLink[];
  className?: string;
};

/**
 * Segmented control whose segments are links that update search params, so the server renders the
 * selected slice (chart ranges, filters). Works without JavaScript.
 */
export function SegmentedNav({ label, items, className }: SegmentedNavProps): React.ReactElement {
  return (
    <nav aria-label={label} className={cn(SEGMENT_TRACK, "max-w-full overflow-x-auto", className)}>
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          scroll={false}
          replace
          aria-current={item.isSelected ? "page" : undefined}
          className={cn(SEGMENT_ITEM, "shrink-0", item.isSelected && SEGMENT_SELECTED)}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
