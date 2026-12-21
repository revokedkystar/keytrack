import { ClipboardCheck } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { getCollegeModules } from "@/lib/db/queries/college";
import { getEvidenceList, getEvidenceOverview } from "@/lib/db/queries/evidence";
import { formatMinutes, pluralise } from "@/lib/format";
import { CollegeSkeleton } from "@/components/college/CollegeSkeleton";
import { CollegeViewNav } from "@/components/college/CollegeViewNav";
import { EvidenceImportButton } from "@/components/college/EvidenceImportButton";
import { EvidenceList } from "@/components/college/EvidenceList";
import { NewEvidenceButton } from "@/components/college/NewEvidenceButton";
import { PageHeader } from "@/components/shell/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = { title: "Evidence" };

export default function EvidencePage(): React.ReactElement {
  return (
    <>
      <PageHeader
        title="College"
        description="Apprenticeship evidence from OneFile, with the photos and documents behind it."
        action={
          <Suspense fallback={null}>
            <EvidenceHeaderActions />
          </Suspense>
        }
      />
      <Suspense fallback={<CollegeSkeleton />}>
        <EvidenceContent />
      </Suspense>
    </>
  );
}

async function EvidenceHeaderActions(): Promise<React.ReactElement> {
  // Read at request time; the cached query is invalidated by tag after each write.
  await connection();
  return (
    <div className="flex items-center gap-2">
      <EvidenceImportButton />
      <NewEvidenceButton modules={await getCollegeModules()} />
    </div>
  );
}

async function EvidenceContent(): Promise<React.ReactElement> {
  await connection();
  const [items, overview, modules] = await Promise.all([
    getEvidenceList(),
    getEvidenceOverview(),
    getCollegeModules(),
  ]);

  return (
    <div className="flex flex-col gap-4">
      <CollegeViewNav view="evidence" />
      {items.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="Build your evidence portfolio"
          description="Import entries from a OneFile export, or add one here, then attach photos of the work as evidence."
          action={<NewEvidenceButton modules={modules} />}
        />
      ) : (
        <>
          <p className="text-subheadline text-label-secondary tabular-nums">
            {[
              pluralise(overview.total, "entry", "entries"),
              overview.totalMinutes > 0
                ? `${formatMinutes(overview.totalMinutes)} off the job`
                : null,
              overview.criteriaCount > 0
                ? `${pluralise(overview.criteriaCount, "criterion", "criteria")} covered`
                : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <EvidenceList items={items} />
        </>
      )}
    </div>
  );
}
