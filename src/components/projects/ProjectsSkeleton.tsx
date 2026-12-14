import { LoadingRegion, Skeleton } from "@/components/ui/Skeleton";

export function ProjectsSkeleton(): React.ReactElement {
  return (
    <LoadingRegion label="Loading projects">
      <Skeleton className="mb-4 h-8 w-96 max-w-full" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-72 rounded-panel" />
        ))}
      </div>
    </LoadingRegion>
  );
}

export function ProjectDetailSkeleton(): React.ReactElement {
  return (
    <LoadingRegion label="Loading project">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Skeleton className="h-[28rem] rounded-panel" />
        <Skeleton className="h-72 rounded-panel" />
      </div>
    </LoadingRegion>
  );
}
