import { LoadingRegion, Skeleton } from "@/components/ui/Skeleton";

export function CollegeSkeleton(): React.ReactElement {
  return (
    <LoadingRegion label="Loading college work">
      <Skeleton className="mb-4 h-8 w-96 max-w-full" />
      <div className="flex flex-col gap-6">
        {Array.from({ length: 2 }, (_, index) => (
          <Skeleton key={index} className="h-48 rounded-card" />
        ))}
      </div>
    </LoadingRegion>
  );
}

export function CollegeDetailSkeleton(): React.ReactElement {
  return (
    <LoadingRegion label="Loading college item">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Skeleton className="h-96 rounded-panel" />
        <Skeleton className="h-72 rounded-panel" />
      </div>
    </LoadingRegion>
  );
}
