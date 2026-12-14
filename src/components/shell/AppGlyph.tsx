import { cn } from "@/lib/cn";

/** Theme-aware version of the app icon for the sidebar. */
export function AppGlyph({ className }: { className?: string }): React.ReactElement {
  return (
    <span
      aria-hidden
      className={cn(
        "flex size-7 items-center justify-center rounded-lg bg-label text-canvas",
        className,
      )}
    >
      <svg viewBox="0 0 100 100" className="size-[62%]" fill="none">
        <polyline
          points="8,78 34,56 54,66 88,24"
          stroke="currentColor"
          strokeWidth="11"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="88" cy="24" r="10" className="fill-accent" />
      </svg>
    </span>
  );
}
