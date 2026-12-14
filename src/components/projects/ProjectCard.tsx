import { Folder, Paperclip } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { formatDate, STATUS_LABELS } from "@/lib/format";
import type { ProjectSummaryDto } from "@/lib/db/queries/projects";
import { ICON_PROPS_SMALL } from "@/components/ui/icon";
import { StatusDot, Tag } from "@/components/ui/Tag";

export function ProjectCard({ project }: { project: ProjectSummaryDto }): React.ReactElement {
  return (
    <Link
      href={`/projects/${project.slug}`}
      className="group flex press flex-col overflow-hidden rounded-panel bg-surface transition-colors hover:bg-elevated"
    >
      <div className="relative aspect-[16/9] bg-fill">
        {project.coverUrl ? (
          <Image
            src={project.coverUrl}
            alt={project.coverAlt || project.title}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover"
            unoptimized={project.coverUrl.toLowerCase().endsWith(".svg")}
          />
        ) : (
          <span className="flex size-full items-center justify-center text-label-tertiary">
            <Folder size={40} strokeWidth={1.25} absoluteStrokeWidth aria-hidden />
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="truncate text-headline text-label">{project.title}</h3>
          <Tag
            tone={project.status === "in_progress" ? "accent" : "neutral"}
            className="shrink-0 gap-1.5"
          >
            <StatusDot isActive={project.status === "in_progress"} />
            {STATUS_LABELS[project.status]}
          </Tag>
        </div>
        <p className="line-clamp-2 text-subheadline text-label-secondary">
          {project.summary || "No summary yet."}
        </p>
        <p className="mt-auto flex items-center gap-3 pt-1 text-footnote text-label-secondary tabular-nums">
          <span className="flex items-center gap-1">
            <Paperclip {...ICON_PROPS_SMALL} size={14} aria-hidden />
            {project.assetCount} {project.assetCount === 1 ? "file" : "files"}
          </span>
          <span>Updated {formatDate(project.updatedAt, "medium")}</span>
        </p>
      </div>
    </Link>
  );
}
