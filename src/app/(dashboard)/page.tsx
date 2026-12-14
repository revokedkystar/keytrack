import { ChartLine, Folder, GraduationCap, Images, NotebookPen } from "lucide-react";
import { io } from "next/cache";
import { Suspense } from "react";
import { getCollegeOverview } from "@/lib/db/queries/college";
import { getDiaryCount, getDiaryList } from "@/lib/db/queries/diary";
import { getMediaCount, getRecentMediaItems } from "@/lib/db/queries/photos";
import { getProgressOverview, getRecentProgressLogs } from "@/lib/db/queries/progress";
import { getProjectCounts } from "@/lib/db/queries/projects";
import { formatDate, formatMetric, LOCATION_LABELS } from "@/lib/format";
import { PROGRESS_FILTER_SCHEMA } from "@/lib/validators";
import { ProgressChartCard } from "@/components/charts/ProgressChartCard";
import { ProgressSummaryRow } from "@/components/charts/ProgressSummaryRow";
import { HomeSkeleton } from "@/components/home/HomeSkeleton";
import { ModuleCard } from "@/components/home/ModuleCard";
import { AddProgressButton } from "@/components/progress/AddProgressButton";
import { PageHeader } from "@/components/shell/PageHeader";

export default function HomePage({ searchParams }: PageProps<"/">): React.ReactElement {
  return (
    <>
      <PageHeader
        title="Overview"
        description="Your work log, college, notes and builds in one place."
        action={<AddProgressButton />}
      />
      <Suspense fallback={<HomeSkeleton />}>
        <HomeContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function HomeContent({
  searchParams,
}: {
  searchParams: PageProps<"/">["searchParams"];
}): Promise<React.ReactElement> {
  const filter = { ...PROGRESS_FILTER_SCHEMA.parse(await searchParams), category: "all" as const };
  // The summary windows count back from now, so this must render per request.
  await io();
  const [
    overview,
    latestLogs,
    college,
    mediaCount,
    recentPhotos,
    diaryCount,
    diaryLatest,
    projectCounts,
  ] = await Promise.all([
    getProgressOverview(filter, new Date()),
    getRecentProgressLogs("all", 1),
    getCollegeOverview(),
    getMediaCount(),
    getRecentMediaItems(1),
    getDiaryCount(),
    getDiaryList(),
    getProjectCounts(),
  ]);

  const latestLog = latestLogs[0];
  const latestPhoto = recentPhotos[0];
  const latestEntry = diaryLatest.find((entry) => !entry.isPinned) ?? diaryLatest[0];
  const activeProjects = projectCounts.in_progress;
  const totalProjects = Object.values(projectCounts).reduce((sum, value) => sum + value, 0);

  return (
    <div className="flex flex-col gap-6">
      <ProgressChartCard
        overview={overview}
        filter={filter}
        basePath="/"
        showCategoryFilter={false}
      />
      <ProgressSummaryRow summary={overview.summary} />

      <section aria-labelledby="modules-title" className="flex flex-col gap-3">
        <h2 id="modules-title" className="text-title-sm text-label">
          Modules
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <ModuleCard
            href="/progress"
            icon={ChartLine}
            title="Progress"
            metric={formatMetric(overview.summary.entryCount)}
            metricLabel={overview.summary.entryCount === 1 ? "entry" : "entries"}
          >
            {latestLog ? `Latest: ${latestLog.title}` : "Nothing logged yet"}
          </ModuleCard>
          <ModuleCard
            href="/college"
            icon={GraduationCap}
            title="College"
            metric={formatMetric(college.open)}
            metricLabel="open"
          >
            {college.nextDue
              ? `Next due: ${college.nextDue.title}, ${formatDate(college.nextDue.itemDate, "short")}`
              : college.total > 0
                ? "Nothing due"
                : "No college work yet"}
          </ModuleCard>
          <ModuleCard
            href="/photos"
            icon={Images}
            title="Photos"
            metric={formatMetric(mediaCount)}
            metricLabel="photos"
          >
            {latestPhoto
              ? `${LOCATION_LABELS[latestPhoto.locationTag]}, ${formatDate(latestPhoto.takenAt, "short")}`
              : "No photos yet"}
          </ModuleCard>
          <ModuleCard
            href="/diary"
            icon={NotebookPen}
            title="Diary"
            metric={formatMetric(diaryCount)}
            metricLabel="entries"
          >
            {latestEntry ? `Latest: ${latestEntry.title}` : "No entries yet"}
          </ModuleCard>
          <ModuleCard
            href="/projects"
            icon={Folder}
            title="Projects"
            metric={formatMetric(totalProjects)}
            metricLabel="projects"
          >
            {`${formatMetric(activeProjects)} in progress`}
          </ModuleCard>
        </div>
      </section>
    </div>
  );
}
