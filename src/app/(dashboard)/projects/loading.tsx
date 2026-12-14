import { ProjectsSkeleton } from "@/components/projects/ProjectsSkeleton";
import { PageSkeleton } from "@/components/ui/PageSkeleton";

export default function Loading(): React.ReactElement {
  return (
    <PageSkeleton>
      <ProjectsSkeleton />
    </PageSkeleton>
  );
}
