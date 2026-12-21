import { GraduationCap } from "lucide-react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { connection } from "next/server";
import { Suspense } from "react";
import { getCollegeItems, getCollegeModules } from "@/lib/db/queries/college";
import { COLLEGE_STATUS_LABELS, todayDayKey } from "@/lib/format";
import { COLLEGE_FILTER_SCHEMA, COLLEGE_STATUSES, type CollegeFilter } from "@/lib/validators";
import { CollegeList } from "@/components/college/CollegeList";
import { CollegeSkeleton } from "@/components/college/CollegeSkeleton";
import { CollegeViewNav } from "@/components/college/CollegeViewNav";
import { NewCollegeItemButton } from "@/components/college/NewCollegeItemButton";
import { PageHeader } from "@/components/shell/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { SegmentedNav } from "@/components/ui/SegmentedNav";

export const metadata: Metadata = { title: "College" };

export default function CollegePage({ searchParams }: PageProps<"/college">): React.ReactElement {
  return (
    <>
      <PageHeader
        title="College"
        description="Assignments, coursework and notes, grouped by module, plus your OneFile evidence."
        action={
          <Suspense fallback={null}>
            <NewItemAction />
          </Suspense>
        }
      />
      <Suspense fallback={<CollegeSkeleton />}>
        <CollegeContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function NewItemAction(): Promise<React.ReactElement> {
  // Read at request time; the cached query is invalidated by tag after each write.
  await connection();
  return <NewCollegeItemButton modules={await getCollegeModules()} />;
}

function statusHref(status: CollegeFilter["status"]): string {
  return status === "all" ? "/college" : `/college?status=${status}`;
}

async function CollegeContent({
  searchParams,
}: {
  searchParams: PageProps<"/college">["searchParams"];
}): Promise<React.ReactElement> {
  const filter = COLLEGE_FILTER_SCHEMA.parse(await searchParams);
  // Overdue labels compare against today, so this renders per request.
  await io();
  const [items, modules] = await Promise.all([getCollegeItems(filter.status), getCollegeModules()]);

  return (
    <div className="flex flex-col gap-4">
      <CollegeViewNav view="coursework" />
      <SegmentedNav
        label="Filter by status"
        className="self-start"
        items={[
          { href: statusHref("all"), label: "All", isSelected: filter.status === "all" },
          ...COLLEGE_STATUSES.map((status) => ({
            href: statusHref(status),
            label: COLLEGE_STATUS_LABELS[status] ?? status,
            isSelected: filter.status === status,
          })),
        ]}
      />
      {items.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title={filter.status === "all" ? "Keep your college work in one place" : "Nothing here"}
          description={
            filter.status === "all"
              ? "Add assignments, coursework and notes by module, with the files that go with them."
              : "No college work has this status yet."
          }
          action={filter.status === "all" ? <NewCollegeItemButton modules={modules} /> : undefined}
        />
      ) : (
        <CollegeList items={items} todayKey={todayDayKey()} />
      )}
    </div>
  );
}
