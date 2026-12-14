import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/Skeleton";

/** Route-level loading shell: a large-title placeholder above the module's own skeleton. */
export function PageSkeleton({ children }: { children: ReactNode }): React.ReactElement {
  return (
    <div className="pt-4 md:pt-8">
      <Skeleton className="h-10 w-48" />
      <Skeleton className="mt-2 mb-6 h-4 w-72 max-w-full" />
      {children}
    </div>
  );
}
