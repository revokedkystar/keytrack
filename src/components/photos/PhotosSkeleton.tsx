import { LoadingRegion, Skeleton } from "@/components/ui/Skeleton";

export function PhotosSkeleton(): React.ReactElement {
  return (
    <LoadingRegion label="Loading photos">
      <Skeleton className="mb-4 h-8 w-80 max-w-full" />
      <div className="-mx-gutter grid grid-cols-3 gap-0.5 sm:grid-cols-4 lg:grid-cols-6">
        {Array.from({ length: 18 }, (_, index) => (
          <Skeleton key={index} className="aspect-square rounded-none" />
        ))}
      </div>
    </LoadingRegion>
  );
}
