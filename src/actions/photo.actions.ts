"use server";

import { eq } from "drizzle-orm";
import { runAction, type Invalidation } from "@/lib/action";
import { getDb } from "@/lib/db";
import { mediaItems } from "@/lib/db/schema";
import { CACHE_TAGS } from "@/lib/db/queries/tags";
import { UserFacingError, type Result } from "@/lib/result";
import { deleteObject, objectExists, publicUrlFor } from "@/lib/storage";
import { ID_SCHEMA, REGISTER_MEDIA_SCHEMA, UPDATE_MEDIA_SCHEMA } from "@/lib/validators";

const PHOTO_INVALIDATION: Invalidation = {
  paths: ["/", "/photos", "/projects", "/projects/[slug]"],
  tags: [CACHE_TAGS.photos],
};

export async function registerMediaItem(input: unknown): Promise<Result<{ id: string }>> {
  return runAction(REGISTER_MEDIA_SCHEMA, input, PHOTO_INVALIDATION, async (data) => {
    if (!(await objectExists(data.storageKey))) {
      throw new UserFacingError("The upload did not finish. Try uploading the photo again.");
    }
    const [row] = await getDb()
      .insert(mediaItems)
      .values({
        title: data.title,
        caption: data.caption,
        storageKey: data.storageKey,
        publicUrl: publicUrlFor(data.storageKey),
        mediaType: data.mediaType,
        locationTag: data.locationTag,
        width: data.width,
        height: data.height,
        takenAt: new Date(data.takenAt),
      })
      .returning({ id: mediaItems.id });
    if (!row) throw new Error("Insert returned no row");
    return { id: row.id };
  });
}

export async function updateMediaItem(input: unknown): Promise<Result<{ id: string }>> {
  return runAction(UPDATE_MEDIA_SCHEMA, input, PHOTO_INVALIDATION, async ({ id, ...data }) => {
    const [row] = await getDb()
      .update(mediaItems)
      .set({
        title: data.title,
        caption: data.caption,
        locationTag: data.locationTag,
        takenAt: new Date(data.takenAt),
      })
      .where(eq(mediaItems.id, id))
      .returning({ id: mediaItems.id });
    if (!row) throw new UserFacingError("That photo no longer exists. Refresh the page.");
    return { id: row.id };
  });
}

/** Row and object go together: if the storage delete fails, the transaction rolls back. */
export async function deleteMediaItem(input: unknown): Promise<Result<{ id: string }>> {
  return runAction(ID_SCHEMA, input, PHOTO_INVALIDATION, async ({ id }) =>
    getDb().transaction(async (tx) => {
      const [row] = await tx
        .delete(mediaItems)
        .where(eq(mediaItems.id, id))
        .returning({ id: mediaItems.id, storageKey: mediaItems.storageKey });
      if (!row) throw new UserFacingError("That photo was already deleted.");
      await deleteObject(row.storageKey);
      return { id: row.id };
    }),
  );
}
