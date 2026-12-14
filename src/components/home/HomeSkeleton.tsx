import { LoadingRegion, Skeleton } from "@/components/ui/Skeleton";

export function HomeSkeleton(): React.ReactElement {
  return (
    <LoadingRegion label="Loading overview">
      <div className="flex flex-col gap-6">
        <Skeleton className="h-[26rem] rounded-panel" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-40 rounded-panel" />
          ))}
        </div>
      </div>
    </LoadingRegion>
  );
}
