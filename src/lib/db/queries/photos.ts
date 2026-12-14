import "server-only";
import { count, desc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/lib/db";
import { mediaItems } from "@/lib/db/schema";
import { CACHE_TAGS } from "@/lib/db/queries/tags";
import type { LocationTag, PhotoFilter } from "@/lib/validators";

export type MediaItemDto = {
  id: string;
  title: string;
  caption: string;
  publicUrl: string;
  mediaType: "image" | "video";
  locationTag: LocationTag;
  width: number | null;
  height: number | null;
  takenAt: string;
};

function toDto(row: typeof mediaItems.$inferSelect): MediaItemDto {
  return {
    id: row.id,
    title: row.title,
    caption: row.caption,
    publicUrl: row.publicUrl,
    mediaType: row.mediaType,
    locationTag: row.locationTag as LocationTag,
    width: row.width,
    height: row.height,
    takenAt: row.takenAt.toISOString(),
  };
}

export async function getMediaItems(tag: PhotoFilter["tag"]): Promise<MediaItemDto[]> {
  "use cache";
  cacheTag(CACHE_TAGS.photos);
  cacheLife("hours");
  const rows = await getDb()
    .select()
    .from(mediaItems)
    .where(tag === "all" ? undefined : eq(mediaItems.locationTag, tag))
    .orderBy(desc(mediaItems.takenAt));
  return rows.map(toDto);
}

export async function getRecentMediaItems(limit: number): Promise<MediaItemDto[]> {
  "use cache";
  cacheTag(CACHE_TAGS.photos);
  cacheLife("hours");
  const rows = await getDb()
    .select()
    .from(mediaItems)
    .orderBy(desc(mediaItems.takenAt))
    .limit(limit);
  return rows.map(toDto);
}

export async function getMediaCount(): Promise<number> {
  "use cache";
  cacheTag(CACHE_TAGS.photos);
  cacheLife("hours");
  const [row] = await getDb().select({ value: count() }).from(mediaItems);
  return row?.value ?? 0;
}
