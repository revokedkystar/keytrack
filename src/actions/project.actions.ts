"use server";

import { eq, like, or } from "drizzle-orm";
import { runAction, type Invalidation } from "@/lib/action";
import { getDb } from "@/lib/db";
import { projectAssets, projects } from "@/lib/db/schema";
import { CACHE_TAGS } from "@/lib/db/queries/tags";
import { UserFacingError, type Result } from "@/lib/result";
import { deleteObject, objectExists, presignGet } from "@/lib/storage";
import {
  ATTACH_ASSET_SCHEMA,
  ID_SCHEMA,
  PROJECT_SCHEMA,
  PROJECT_UPDATE_SCHEMA,
  SET_COVER_SCHEMA,
  slugify,
} from "@/lib/validators";

const PROJECT_INVALIDATION: Invalidation = {
  paths: ["/", "/projects", "/projects/[slug]"],
  tags: [CACHE_TAGS.projects],
};

/** "my-build", then "my-build-2", "my-build-3" if taken. */
async function uniqueSlug(title: string, excludeId?: string): Promise<string> {
  const base = slugify(title) || "project";
  const taken = await getDb()
    .select({ slug: projects.slug, id: projects.id })
    .from(projects)
    .where(or(eq(projects.slug, base), like(projects.slug, `${base}-%`)));
  const used = new Set(taken.filter((row) => row.id !== excludeId).map((row) => row.slug));
  if (!used.has(base)) return base;
  let suffix = 2;
  while (used.has(`${base}-${suffix}`)) suffix += 1;
  return `${base}-${suffix}`;
}

export async function createProject(input: unknown): Promise<Result<{ id: string; slug: string }>> {
  return runAction(PROJECT_SCHEMA, input, PROJECT_INVALIDATION, async (data) => {
    const slug = await uniqueSlug(data.title);
    const [row] = await getDb()
      .insert(projects)
      .values({ ...data, slug })
      .returning({ id: projects.id, slug: projects.slug });
    if (!row) throw new Error("Insert returned no row");
    return row;
  });
}

export async function updateProject(input: unknown): Promise<Result<{ id: string; slug: string }>> {
  return runAction(PROJECT_UPDATE_SCHEMA, input, PROJECT_INVALIDATION, async ({ id, ...data }) => {
    const [current] = await getDb().select().from(projects).where(eq(projects.id, id)).limit(1);
    if (!current) throw new UserFacingError("That project no longer exists. Refresh the page.");
    const slug = current.title === data.title ? current.slug : await uniqueSlug(data.title, id);
    const [row] = await getDb()
      .update(projects)
      .set({ ...data, slug })
      .where(eq(projects.id, id))
      .returning({ id: projects.id, slug: projects.slug });
    if (!row) throw new UserFacingError("That project no longer exists. Refresh the page.");
    return row;
  });
}

/** Deletes asset objects first so a storage failure leaves the project intact and retryable. */
export async function deleteProject(input: unknown): Promise<Result<{ id: string }>> {
  return runAction(ID_SCHEMA, input, PROJECT_INVALIDATION, async ({ id }) => {
    const db = getDb();
    const assets = await db
      .select({ storageKey: projectAssets.storageKey })
      .from(projectAssets)
      .where(eq(projectAssets.projectId, id));
    for (const asset of assets) await deleteObject(asset.storageKey);
    const [row] = await db
      .delete(projects)
      .where(eq(projects.id, id))
      .returning({ id: projects.id });
    if (!row) throw new UserFacingError("That project was already deleted.");
    return row;
  });
}

export async function attachProjectAsset(input: unknown): Promise<Result<{ id: string }>> {
  return runAction(ATTACH_ASSET_SCHEMA, input, PROJECT_INVALIDATION, async (data) => {
    if (!(await objectExists(data.storageKey))) {
      throw new UserFacingError("The upload did not finish. Try uploading the file again.");
    }
    const db = getDb();
    const [project] = await db
      .select({ id: projects.id })
      .from(projects)
      .where(eq(projects.id, data.projectId))
      .limit(1);
    if (!project) throw new UserFacingError("That project no longer exists.");
    const [row] = await db.insert(projectAssets).values(data).returning({ id: projectAssets.id });
    if (!row) throw new Error("Insert returned no row");
    await db.update(projects).set({ updatedAt: new Date() }).where(eq(projects.id, data.projectId));
    return row;
  });
}

export async function removeProjectAsset(input: unknown): Promise<Result<{ id: string }>> {
  return runAction(ID_SCHEMA, input, PROJECT_INVALIDATION, async ({ id }) =>
    getDb().transaction(async (tx) => {
      const [row] = await tx
        .delete(projectAssets)
        .where(eq(projectAssets.id, id))
        .returning({ id: projectAssets.id, storageKey: projectAssets.storageKey });
      if (!row) throw new UserFacingError("That file was already removed.");
      await deleteObject(row.storageKey);
      return { id: row.id };
    }),
  );
}

export async function setProjectCover(input: unknown): Promise<Result<{ id: string }>> {
  return runAction(
    SET_COVER_SCHEMA,
    input,
    PROJECT_INVALIDATION,
    async ({ projectId, mediaId }) => {
      const [row] = await getDb()
        .update(projects)
        .set({ coverMediaId: mediaId })
        .where(eq(projects.id, projectId))
        .returning({ id: projects.id });
      if (!row) throw new UserFacingError("That project no longer exists.");
      return row;
    },
  );
}

/** Signed, short-lived download link. Not a mutation, so nothing is revalidated. */
export async function getAssetDownloadUrl(input: unknown): Promise<Result<{ url: string }>> {
  return runAction(ID_SCHEMA, input, { paths: [], tags: [] }, async ({ id }) => {
    const [asset] = await getDb()
      .select({ storageKey: projectAssets.storageKey, fileName: projectAssets.fileName })
      .from(projectAssets)
      .where(eq(projectAssets.id, id))
      .limit(1);
    if (!asset) throw new UserFacingError("That file no longer exists.");
    return { url: await presignGet(asset.storageKey, asset.fileName) };
  });
}
