/** Cache tags shared by cached reads (cacheTag) and Server Actions (updateTag). */
export const CACHE_TAGS = {
  progress: "progress",
  photos: "photos",
  diary: "diary",
  projects: "projects",
  college: "college",
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];
