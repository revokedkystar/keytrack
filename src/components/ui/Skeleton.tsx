import { cn } from "@/lib/cn";

/** Static placeholder block. No shimmer: calm loading, and nothing to disable for reduced motion. */
export function Skeleton({ className }: { className?: string }): React.ReactElement {
  return <div aria-hidden className={cn("rounded-small bg-fill", className)} />;
}

export function LoadingRegion({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}): React.ReactElement {
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
