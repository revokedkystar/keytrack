import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import {
  attachEvidenceFile,
  getEvidenceFileDownloadUrl,
  removeEvidenceFile,
} from "@/actions/evidence.actions";
import { getCollegeModules } from "@/lib/db/queries/college";
import { getEvidence, type EvidenceFileDto } from "@/lib/db/queries/evidence";
import { minutesToHoursText } from "@/lib/evidence-import";
import { EVIDENCE_SOURCE_LABELS, formatDate, formatMinutes } from "@/lib/format";
import { presignGet } from "@/lib/storage";
import { CollegeDetailSkeleton } from "@/components/college/CollegeSkeleton";
import { EvidenceActions } from "@/components/college/EvidenceActions";
import { EvidencePhotos } from "@/components/college/EvidencePhotos";
import { LargeTitle } from "@/components/shell/LargeTitle";
import { Card, CardHeader } from "@/components/ui/Card";
import { FileDropzone } from "@/components/ui/FileDropzone";
import { FileList } from "@/components/ui/FileList";
import { ICON_PROPS } from "@/components/ui/icon";
import { Markdown } from "@/components/ui/Markdown";
import { Tag } from "@/components/ui/Tag";

export const metadata: Metadata = { title: "Evidence" };

/** Formats browsers can show inline. HEIC stays a download, as most browsers cannot draw it. */
const INLINE_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

function isPhoto(file: EvidenceFileDto): boolean {
  return INLINE_IMAGE_TYPES.has(file.mimeType);
}

export default function EvidenceDetailPage({
  params,
}: PageProps<"/college/evidence/[id]">): React.ReactElement {
  return (
    <div className="pt-4 md:pt-8">
      <Link
        href="/college/evidence"
        className="mb-2 -ml-2 inline-flex h-11 press items-center gap-0.5 rounded-control pr-2 text-body text-accent-text"
      >
        <ChevronLeft {...ICON_PROPS} aria-hidden />
        Evidence
      </Link>
      <Suspense fallback={<CollegeDetailSkeleton />}>
        <EvidenceDetail params={params} />
      </Suspense>
    </div>
  );
}

async function EvidenceDetail({
  params,
}: {
  params: PageProps<"/college/evidence/[id]">["params"];
}): Promise<React.ReactElement> {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [evidence, modules] = await Promise.all([getEvidence(id), getCollegeModules()]);
  if (!evidence) notFound();
  // Photo links are signed per request and expire, so they are never cached.
  await io();
  const photoFiles = evidence.files.filter(isPhoto);
  const photos = await Promise.all(
    photoFiles.map(async (file) => ({
      id: file.id,
      fileName: file.fileName,
      url: await presignGet(file.storageKey),
    })),
  );
  const documents = evidence.files
    .filter((file) => !isPhoto(file))
    .map(({ id: fileId, fileName, fileSizeBytes, createdAt }) => ({
      id: fileId,
      fileName,
      fileSizeBytes,
      createdAt,
    }));

  return (
    <article className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          {evidence.module ? (
            <p className="text-subheadline font-medium text-label-secondary">{evidence.module}</p>
          ) : null}
          <LargeTitle title={evidence.title} />
          <p className="mt-2 flex flex-wrap items-center gap-2 text-footnote text-label-secondary tabular-nums">
            <Tag tone={evidence.source === "onefile" ? "accent" : "neutral"}>
              {EVIDENCE_SOURCE_LABELS[evidence.source]}
            </Tag>
            <span>{formatDate(evidence.evidenceDate, "medium")}</span>
            {evidence.externalRef ? <span>Ref {evidence.externalRef}</span> : null}
            {evidence.offTheJobMinutes ? (
              <span>{formatMinutes(evidence.offTheJobMinutes)} off the job</span>
            ) : null}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <EvidenceActions
            evidence={{
              id: evidence.id,
              title: evidence.title,
              evidenceDate: evidence.evidenceDate,
              module: evidence.module ?? "",
              externalRef: evidence.externalRef ?? "",
              criteria: evidence.criteria.join(", "),
              hours: minutesToHoursText(evidence.offTheJobMinutes),
              descriptionMd: evidence.descriptionMd,
              isImported: evidence.source === "onefile",
            }}
            modules={modules}
          />
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex flex-col gap-6">
          <Card aria-labelledby="evidence-photos-title">
            <CardHeader
              titleId="evidence-photos-title"
              title="Photos"
              description={
                photos.length > 0
                  ? `${photos.length} attached`
                  : "Photos of the job, the finished work or your notes"
              }
            />
            <div className="flex flex-col gap-3">
              <EvidencePhotos photos={photos} />
              <FileDropzone
                namespace="college"
                attach={attachEvidenceFile}
                target={{ evidenceId: evidence.id }}
                accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                allowCamera
                buttonLabel="Add photos"
                hint="Drop photos here. HEIC photos are kept as downloads."
                inputLabel="Add evidence photos"
              />
            </div>
          </Card>

          <Card aria-labelledby="evidence-description-title">
            <CardHeader titleId="evidence-description-title" title="Description" />
            {evidence.descriptionMd.trim() ? (
              <Markdown source={evidence.descriptionMd} />
            ) : (
              <p className="text-subheadline text-label-secondary">
                No description yet. Use Edit to say what you did and what it shows.
              </p>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card aria-labelledby="evidence-criteria-title">
            <CardHeader titleId="evidence-criteria-title" title="Criteria" />
            {evidence.criteria.length > 0 ? (
              <ul className="flex flex-wrap gap-1.5" aria-label="Criteria and KSBs">
                {evidence.criteria.map((criterion) => (
                  <li key={criterion}>
                    <Tag>{criterion}</Tag>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-subheadline text-label-secondary">
                No criteria yet. Use Edit to add the KSBs this evidence covers.
              </p>
            )}
          </Card>

          <Card aria-labelledby="evidence-files-title">
            <CardHeader
              titleId="evidence-files-title"
              title="Documents"
              description={`${documents.length} attached`}
            />
            <div className="flex flex-col gap-3">
              <FileList
                files={documents}
                getDownloadUrl={getEvidenceFileDownloadUrl}
                remove={removeEvidenceFile}
              />
              <FileDropzone
                namespace="college"
                attach={attachEvidenceFile}
                target={{ evidenceId: evidence.id }}
                hint="Drop witness statements, PDFs or other documents here."
                inputLabel="Add evidence documents"
              />
            </div>
          </Card>

          <p className="text-footnote text-label-secondary tabular-nums">
            Updated {formatDate(evidence.updatedAt, "medium")}
          </p>
        </div>
      </div>
    </article>
  );
}
