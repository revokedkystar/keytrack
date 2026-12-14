import { HomeSkeleton } from "@/components/home/HomeSkeleton";
import { PageSkeleton } from "@/components/ui/PageSkeleton";

export default function Loading(): React.ReactElement {
  return (
    <PageSkeleton>
      <HomeSkeleton />
    </PageSkeleton>
  );
}
