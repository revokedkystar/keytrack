import { ChartLine } from "lucide-react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { getCoverage, getProgressOverview, getRecentProgressLogs } from "@/lib/db/queries/progress";
import { PROGRESS_FILTER_SCHEMA } from "@/lib/validators";
import { ProgressChartCard } from "@/components/charts/ProgressChartCard";
import { ProgressSummaryRow } from "@/components/charts/ProgressSummaryRow";
import { AddProgressButton } from "@/components/progress/AddProgressButton";
import { CoverageCard } from "@/components/progress/CoverageCard";
import { ProgressHistory } from "@/components/progress/ProgressHistory";
import { PageHeader } from "@/components/shell/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { ProgressSkeleton } from "@/components/progress/ProgressSkeleton";

export const metadata: Metadata = { title: "Progress" };

const HISTORY_LIMIT = 120;

export default function ProgressPage({ searchParams }: PageProps<"/progress">): React.ReactElement {
  return (
    <>
      <PageHeader
        title="Progress"
        description="Log on-the-job tasks, what you learnt, and how it went."
        action={<AddProgressButton />}
      />
      <Suspense fallback={<ProgressSkeleton />}>
        <ProgressContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function ProgressContent({
  searchParams,
}: {
  searchParams: PageProps<"/progress">["searchParams"];
}): Promise<React.ReactElement> {
  const filter = PROGRESS_FILTER_SCHEMA.parse(await searchParams);
  // The summary windows count back from now, so this must render per request.
  await io();
  const [overview, coverage, logs] = await Promise.all([
    getProgressOverview(filter, new Date()),
    getCoverage(),
    getRecentProgressLogs(filter.category, HISTORY_LIMIT),
  ]);

  if (coverage.areas.length === 0) {
    return (
      <EmptyState
        icon={ChartLine}
        title="Start your work log"
        description="Add an entry for each task, skill or reflection. Your progress chart builds from every entry."
        action={<AddProgressButton />}
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <ProgressSummaryRow summary={overview.summary} />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <ProgressChartCard overview={overview} filter={filter} basePath="/progress" />
        <CoverageCard coverage={coverage} />
      </div>
      <section aria-labelledby="history-title" className="flex flex-col gap-3">
        <h2 id="history-title" className="text-title-sm text-label">
          History
        </h2>
        {logs.length > 0 ? (
          <ProgressHistory logs={logs} />
        ) : (
          <p className="text-subheadline text-label-secondary">No entries in this area yet.</p>
        )}
      </section>
    </div>
  );
}
