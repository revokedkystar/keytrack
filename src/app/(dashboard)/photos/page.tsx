import { Images } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { getMediaItems } from "@/lib/db/queries/photos";
import { LOCATION_LABELS } from "@/lib/format";
import { LOCATION_TAGS, PHOTO_FILTER_SCHEMA, type PhotoFilter } from "@/lib/validators";
import { PhotoGallery } from "@/components/photos/PhotoGallery";
import { PhotosSkeleton } from "@/components/photos/PhotosSkeleton";
import { PhotoUploader } from "@/components/photos/PhotoUploader";
import { PageHeader } from "@/components/shell/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { SegmentedNav } from "@/components/ui/SegmentedNav";

export const metadata: Metadata = { title: "Photos" };

export default function PhotosPage({ searchParams }: PageProps<"/photos">): React.ReactElement {
  return (
    <>
      <PageHeader
        title="Photos"
        description="Quick snaps from the lab, workshop and shop."
        action={<PhotoUploader />}
      />
      <Suspense fallback={<PhotosSkeleton />}>
        <PhotosContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function tagHref(tag: PhotoFilter["tag"]): string {
  return tag === "all" ? "/photos" : `/photos?tag=${tag}`;
}

async function PhotosContent({
  searchParams,
}: {
  searchParams: PageProps<"/photos">["searchParams"];
}): Promise<React.ReactElement> {
  const filter = PHOTO_FILTER_SCHEMA.parse(await searchParams);
  const items = await getMediaItems(filter.tag);

  return (
    <div className="flex flex-col gap-4">
      <SegmentedNav
        label="Filter by location"
        className="self-start"
        items={[
          { href: tagHref("all"), label: "All", isSelected: filter.tag === "all" },
          ...LOCATION_TAGS.map((tag) => ({
            href: tagHref(tag),
            label: LOCATION_LABELS[tag] ?? tag,
            isSelected: filter.tag === tag,
          })),
        ]}
      />
      {items.length === 0 ? (
        <EmptyState
          icon={Images}
          title={
            filter.tag === "all"
              ? "Keep a visual log"
              : `No ${LOCATION_LABELS[filter.tag]?.toLowerCase()} photos yet`
          }
          description="Upload lab, workshop and shop photos with a caption, so you can see how builds evolved."
          action={<PhotoUploader />}
        />
      ) : (
        <PhotoGallery items={items} initialPhotoId={filter.photo} />
      )}
    </div>
  );
}
