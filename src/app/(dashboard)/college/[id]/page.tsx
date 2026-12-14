import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import {
  attachCollegeFile,
  getCollegeFileDownloadUrl,
  removeCollegeFile,
} from "@/actions/college.actions";
import { getCollegeItem, getCollegeModules } from "@/lib/db/queries/college";
import {
  COLLEGE_KIND_LABELS,
  COLLEGE_STATUS_LABELS,
  collegeDateLabel,
  formatDate,
  todayDayKey,
} from "@/lib/format";
import { CollegeDetailSkeleton } from "@/components/college/CollegeSkeleton";
import { CollegeItemActions } from "@/components/college/CollegeItemActions";
import { LargeTitle } from "@/components/shell/LargeTitle";
import { Card, CardHeader } from "@/components/ui/Card";
import { FileDropzone } from "@/components/ui/FileDropzone";
import { FileList } from "@/components/ui/FileList";
import { ICON_PROPS } from "@/components/ui/icon";
import { Markdown } from "@/components/ui/Markdown";
import { StatusDot, Tag } from "@/components/ui/Tag";

export const metadata: Metadata = { title: "College item" };

export default function CollegeItemPage({
  params,
}: PageProps<"/college/[id]">): React.ReactElement {
  return (
    <div className="pt-4 md:pt-8">
      <Link
        href="/college"
        className="mb-2 -ml-2 inline-flex h-11 press items-center gap-0.5 rounded-control pr-2 text-body text-accent-text"
      >
        <ChevronLeft {...ICON_PROPS} aria-hidden />
        College
      </Link>
      <Suspense fallback={<CollegeDetailSkeleton />}>
        <CollegeItemDetail params={params} />
      </Suspense>
    </div>
  );
}

async function CollegeItemDetail({
  params,
}: {
  params: PageProps<"/college/[id]">["params"];
}): Promise<React.ReactElement> {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [item, modules] = await Promise.all([getCollegeItem(id), getCollegeModules()]);
  if (!item) notFound();
  // The overdue label compares against today, so this renders per request.
  await io();

  return (
    <article className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-subheadline font-medium text-label-secondary">{item.module}</p>
          <LargeTitle title={item.title} />
          <p className="mt-2 flex flex-wrap items-center gap-2 text-footnote text-label-secondary tabular-nums">
            <Tag tone={item.status === "in_progress" ? "accent" : "neutral"} className="gap-1.5">
              <StatusDot isActive={item.status === "in_progress"} />
              {COLLEGE_STATUS_LABELS[item.status]}
            </Tag>
            <span>{COLLEGE_KIND_LABELS[item.kind]}</span>
            <span>{collegeDateLabel(item.status, item.itemDate, todayDayKey())}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <CollegeItemActions
            item={{
              id: item.id,
              module: item.module,
              title: item.title,
              kind: item.kind,
              itemDate: item.itemDate,
              status: item.status,
              grade: item.grade ?? "",
              notesMd: item.notesMd,
            }}
            modules={modules}
          />
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Card aria-labelledby="college-notes-title">
          <CardHeader titleId="college-notes-title" title="Notes" />
          {item.notesMd.trim() ? (
            <Markdown source={item.notesMd} />
          ) : (
            <p className="text-subheadline text-label-secondary">
              No notes yet. Use Edit to add the brief, feedback or revision points.
            </p>
          )}
        </Card>

        <div className="flex flex-col gap-6">
          <Card aria-labelledby="college-result-title">
            <CardHeader titleId="college-result-title" title="Result" />
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-subheadline">
              <dt className="text-label-secondary">Grade</dt>
              <dd className="text-label">{item.grade ?? "Not graded yet"}</dd>
              <dt className="text-label-secondary">Updated</dt>
              <dd className="text-label tabular-nums">{formatDate(item.updatedAt, "medium")}</dd>
            </dl>
          </Card>

          <Card aria-labelledby="college-files-title">
            <CardHeader
              titleId="college-files-title"
              title="Files"
              description={`${item.files.length} attached`}
            />
            <div className="flex flex-col gap-3">
              <FileList
                files={item.files}
                getDownloadUrl={getCollegeFileDownloadUrl}
                remove={removeCollegeFile}
              />
              <FileDropzone
                namespace="college"
                attach={attachCollegeFile}
                target={{ itemId: item.id }}
                hint="Drop PDFs, documents, slides or screenshots here."
                inputLabel="Add college files"
              />
            </div>
          </Card>
        </div>
      </div>
    </article>
  );
}
