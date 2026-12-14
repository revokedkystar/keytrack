import { LoadingRegion, Skeleton } from "@/components/ui/Skeleton";

export function ProgressSkeleton(): React.ReactElement {
  return (
    <LoadingRegion label="Loading progress">
      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-28 rounded-card" />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Skeleton className="h-96 rounded-panel" />
          <Skeleton className="h-96 rounded-panel" />
        </div>
      </div>
    </LoadingRegion>
  );
}
