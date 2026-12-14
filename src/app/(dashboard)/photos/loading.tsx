import { PhotosSkeleton } from "@/components/photos/PhotosSkeleton";
import { PageSkeleton } from "@/components/ui/PageSkeleton";

export default function Loading(): React.ReactElement {
  return (
    <PageSkeleton>
      <PhotosSkeleton />
    </PageSkeleton>
  );
}
