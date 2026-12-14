import { ProgressSkeleton } from "@/components/progress/ProgressSkeleton";
import { PageSkeleton } from "@/components/ui/PageSkeleton";

export default function Loading(): React.ReactElement {
  return (
    <PageSkeleton>
      <ProgressSkeleton />
    </PageSkeleton>
  );
}
