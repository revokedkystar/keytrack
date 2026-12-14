import { ProjectDetailSkeleton } from "@/components/projects/ProjectsSkeleton";
import { PageSkeleton } from "@/components/ui/PageSkeleton";

export default function Loading(): React.ReactElement {
  return (
    <PageSkeleton>
      <ProjectDetailSkeleton />
    </PageSkeleton>
  );
}
