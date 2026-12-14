import "server-only";
import { asc, count, desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/lib/db";
import { mediaItems, projectAssets, projects } from "@/lib/db/schema";
import { CACHE_TAGS } from "@/lib/db/queries/tags";
import type { ProjectFilter, ProjectStatus } from "@/lib/validators";

export type ProjectSummaryDto = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  status: ProjectStatus;
  repoUrl: string | null;
  liveUrl: string | null;
  coverUrl: string | null;
  coverAlt: string | null;
  assetCount: number;
  updatedAt: string;
};

export type ProjectAssetDto = {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  createdAt: string;
};

export type ProjectDetailDto = ProjectSummaryDto & {
  buildLogMd: string;
  coverMediaId: string | null;
  createdAt: string;
  assets: ProjectAssetDto[];
};

const STATUS_ORDER: Record<ProjectStatus, number> = {
  in_progress: 0,
  idea: 1,
  completed: 2,
  archived: 3,
};

export async function getProjects(status: ProjectFilter["status"]): Promise<ProjectSummaryDto[]> {
  "use cache";
  cacheTag(CACHE_TAGS.projects, CACHE_TAGS.photos);
  cacheLife("hours");
  const db = getDb();
  const rows = await db
    .select({
      project: projects,
      coverUrl: mediaItems.publicUrl,
      coverAlt: mediaItems.caption,
      assetCount: count(projectAssets.id),
    })
    .from(projects)
    .leftJoin(mediaItems, eq(mediaItems.id, projects.coverMediaId))
    .leftJoin(projectAssets, eq(projectAssets.projectId, projects.id))
    .where(status === "all" ? undefined : eq(projects.status, status))
    .groupBy(projects.id, mediaItems.id)
    .orderBy(desc(projects.updatedAt));

  return rows
    .map(({ project, coverUrl, coverAlt, assetCount }) => ({
      id: project.id,
      slug: project.slug,
      title: project.title,
      summary: project.summary,
      status: project.status,
      repoUrl: project.repoUrl,
      liveUrl: project.liveUrl,
      coverUrl,
      coverAlt,
      assetCount,
      updatedAt: project.updatedAt.toISOString(),
    }))
    .sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]);
}

export async function getProjectBySlug(slug: string): Promise<ProjectDetailDto | null> {
  "use cache";
  cacheTag(CACHE_TAGS.projects, CACHE_TAGS.photos);
  cacheLife("hours");
  const db = getDb();
  const [row] = await db
    .select({ project: projects, coverUrl: mediaItems.publicUrl, coverAlt: mediaItems.caption })
    .from(projects)
    .leftJoin(mediaItems, eq(mediaItems.id, projects.coverMediaId))
    .where(eq(projects.slug, slug))
    .limit(1);
  if (!row) return null;

  const assets = await db
    .select()
    .from(projectAssets)
    .where(eq(projectAssets.projectId, row.project.id))
    .orderBy(asc(projectAssets.fileName));

  return {
    id: row.project.id,
    slug: row.project.slug,
    title: row.project.title,
    summary: row.project.summary,
    buildLogMd: row.project.buildLogMd,
    status: row.project.status,
    repoUrl: row.project.repoUrl,
    liveUrl: row.project.liveUrl,
    coverMediaId: row.project.coverMediaId,
    coverUrl: row.coverUrl,
    coverAlt: row.coverAlt,
    assetCount: assets.length,
    createdAt: row.project.createdAt.toISOString(),
    updatedAt: row.project.updatedAt.toISOString(),
    assets: assets.map((asset) => ({
      id: asset.id,
      fileName: asset.fileName,
      fileSizeBytes: asset.fileSizeBytes,
      mimeType: asset.mimeType,
      createdAt: asset.createdAt.toISOString(),
    })),
  };
}

export async function getProjectCounts(): Promise<Record<ProjectStatus, number>> {
  "use cache";
  cacheTag(CACHE_TAGS.projects);
  cacheLife("hours");
  const rows = await getDb()
    .select({ status: projects.status, value: count() })
    .from(projects)
    .groupBy(projects.status);
  const counts: Record<ProjectStatus, number> = {
    idea: 0,
    in_progress: 0,
    completed: 0,
    archived: 0,
  };
  for (const row of rows) counts[row.status] = row.value;
  return counts;
}
