import { LoadingRegion, Skeleton } from "@/components/ui/Skeleton";

export function DiaryListSkeleton(): React.ReactElement {
  return (
    <LoadingRegion label="Loading entries">
      <div className="flex flex-col gap-3">
        <Skeleton className="h-control" />
        <Skeleton className="h-80 rounded-card" />
      </div>
    </LoadingRegion>
  );
}

export function DiaryEditorSkeleton(): React.ReactElement {
  return (
    <LoadingRegion label="Loading entry">
      <Skeleton className="h-[70dvh] rounded-panel" />
    </LoadingRegion>
  );
}
