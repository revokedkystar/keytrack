import { ChevronLeft, ExternalLink, Folder } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  attachProjectAsset,
  getAssetDownloadUrl,
  removeProjectAsset,
} from "@/actions/project.actions";
import { getRecentMediaItems } from "@/lib/db/queries/photos";
import { getProjectBySlug } from "@/lib/db/queries/projects";
import { formatDate, STATUS_LABELS } from "@/lib/format";
import { CoverPicker } from "@/components/projects/CoverPicker";
import { ProjectDetailSkeleton } from "@/components/projects/ProjectsSkeleton";
import { ProjectActions } from "@/components/projects/ProjectActions";
import { LargeTitle } from "@/components/shell/LargeTitle";
import { buttonClasses } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { FileDropzone } from "@/components/ui/FileDropzone";
import { FileList } from "@/components/ui/FileList";
import { ICON_PROPS } from "@/components/ui/icon";
import { Markdown } from "@/components/ui/Markdown";
import { StatusDot, Tag } from "@/components/ui/Tag";

export const metadata: Metadata = { title: "Project" };

const COVER_CHOICES = 24;

export default function ProjectPage({ params }: PageProps<"/projects/[slug]">): React.ReactElement {
  return (
    <div className="pt-4 md:pt-8">
      <Link
        href="/projects"
        className="mb-2 -ml-2 inline-flex h-11 press items-center gap-0.5 rounded-control pr-2 text-body text-accent-text"
      >
        <ChevronLeft {...ICON_PROPS} aria-hidden />
        Projects
      </Link>
      <Suspense fallback={<ProjectDetailSkeleton />}>
        <ProjectDetail params={params} />
      </Suspense>
    </div>
  );
}

async function ProjectDetail({
  params,
}: {
  params: PageProps<"/projects/[slug]">["params"];
}): Promise<React.ReactElement> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);
  if (!project) notFound();
  const photos = await getRecentMediaItems(COVER_CHOICES);

  return (
    <article className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <LargeTitle title={project.title} />
          <p className="mt-2 flex flex-wrap items-center gap-2 text-footnote text-label-secondary tabular-nums">
            <Tag tone={project.status === "in_progress" ? "accent" : "neutral"} className="gap-1.5">
              <StatusDot isActive={project.status === "in_progress"} />
              {STATUS_LABELS[project.status]}
            </Tag>
            <span>Started {formatDate(project.createdAt, "medium")}</span>
            <span>Updated {formatDate(project.updatedAt, "medium")}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ProjectActions
            project={{
              id: project.id,
              slug: project.slug,
              title: project.title,
              summary: project.summary,
              buildLogMd: project.buildLogMd,
              status: project.status,
              repoUrl: project.repoUrl ?? "",
              liveUrl: project.liveUrl ?? "",
            }}
          />
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-6">
          <div className="relative aspect-[16/9] overflow-hidden rounded-panel bg-surface">
            {project.coverUrl ? (
              <Image
                src={project.coverUrl}
                alt={project.coverAlt || project.title}
                fill
                priority
                sizes="(min-width: 1024px) 66vw, 100vw"
                className="object-cover"
                unoptimized={project.coverUrl.toLowerCase().endsWith(".svg")}
              />
            ) : (
              <span className="flex size-full items-center justify-center text-label-tertiary">
                <Folder size={48} strokeWidth={1.25} absoluteStrokeWidth aria-hidden />
              </span>
            )}
            <div className="absolute right-3 bottom-3">
              <CoverPicker
                projectId={project.id}
                currentMediaId={project.coverMediaId}
                photos={photos}
              />
            </div>
          </div>

          <Card aria-labelledby="build-log-title">
            <CardHeader titleId="build-log-title" title="Build log" />
            {project.buildLogMd.trim() ? (
              <Markdown source={project.buildLogMd} />
            ) : (
              <p className="text-subheadline text-label-secondary">No build log yet.</p>
            )}
          </Card>
        </div>

        <div className="flex flex-col gap-6">
          <Card aria-labelledby="about-title">
            <CardHeader titleId="about-title" title="About" />
            <p className="text-body text-label">{project.summary || "No summary yet."}</p>
            {project.repoUrl || project.liveUrl ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {project.repoUrl ? (
                  <a
                    href={project.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClasses("tinted", "small")}
                  >
                    Repository
                    <ExternalLink {...ICON_PROPS} size={14} aria-hidden />
                  </a>
                ) : null}
                {project.liveUrl ? (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={buttonClasses("gray", "small")}
                  >
                    Live site
                    <ExternalLink {...ICON_PROPS} size={14} aria-hidden />
                  </a>
                ) : null}
              </div>
            ) : null}
          </Card>

          <Card aria-labelledby="files-title">
            <CardHeader
              titleId="files-title"
              title="Files"
              description={`${project.assets.length} attached`}
            />
            <div className="flex flex-col gap-3">
              <FileList
                files={project.assets}
                getDownloadUrl={getAssetDownloadUrl}
                remove={removeProjectAsset}
              />
              <FileDropzone
                namespace="projects"
                attach={attachProjectAsset}
                target={{ projectId: project.id }}
                hint="Drop schematics, firmware, zips or notes here."
                inputLabel="Add project files"
              />
            </div>
          </Card>
        </div>
      </div>
    </article>
  );
}
