import { CollegeSkeleton } from "@/components/college/CollegeSkeleton";
import { PageSkeleton } from "@/components/ui/PageSkeleton";

export default function Loading(): React.ReactElement {
  return (
    <PageSkeleton>
      <CollegeSkeleton />
    </PageSkeleton>
  );
}
