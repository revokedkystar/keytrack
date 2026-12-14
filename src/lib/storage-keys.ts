/**
 * Pure storage rules shared by the presign route (authoritative) and the uploader (early feedback).
 * Keys are never derived from user input: namespace + UUID + an extension taken from an allow-list.
 */

export const STORAGE_NAMESPACES = ["photos", "projects", "college", "thumbnails"] as const;
export type StorageNamespace = (typeof STORAGE_NAMESPACES)[number];

export const UPLOAD_NAMESPACES = ["photos", "projects", "college"] as const;
export type UploadNamespace = (typeof UPLOAD_NAMESPACES)[number];

const MB = 1024 * 1024;

export const PHOTO_MIME_EXTENSIONS: Readonly<Record<string, string>> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
  "image/avif": "avif",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
};

export const PROJECT_MIME_EXTENSIONS: Readonly<Record<string, string>> = {
  ...PHOTO_MIME_EXTENSIONS,
  "application/pdf": "pdf",
  "application/zip": "zip",
  "application/x-zip-compressed": "zip",
  "application/gzip": "gz",
  "application/json": "json",
  "text/plain": "txt",
  "text/markdown": "md",
  "text/csv": "csv",
  "model/stl": "stl",
  "application/sla": "stl",
  "application/octet-stream": "bin",
};

/** Coursework, notes and screenshots: documents, slides, spreadsheets and still images. */
export const COLLEGE_MIME_EXTENSIONS: Readonly<Record<string, string>> = {
  "application/pdf": "pdf",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.ms-powerpoint": "ppt",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
  "application/vnd.ms-excel": "xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/vnd.oasis.opendocument.text": "odt",
  "application/rtf": "rtf",
  "text/plain": "txt",
  "text/markdown": "md",
  "text/csv": "csv",
  "application/zip": "zip",
  "application/x-zip-compressed": "zip",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
  "image/heif": "heif",
  "image/gif": "gif",
};

export const MAX_UPLOAD_BYTES: Readonly<Record<UploadNamespace, number>> = {
  photos: 40 * MB,
  projects: 200 * MB,
  college: 100 * MB,
};

const MIME_EXTENSIONS: Readonly<Record<UploadNamespace, Readonly<Record<string, string>>>> = {
  photos: PHOTO_MIME_EXTENSIONS,
  projects: PROJECT_MIME_EXTENSIONS,
  college: COLLEGE_MIME_EXTENSIONS,
};

export function allowedMimeTypes(namespace: UploadNamespace): Readonly<Record<string, string>> {
  return MIME_EXTENSIONS[namespace];
}

export function isAllowedUpload(
  namespace: UploadNamespace,
  mimeType: string,
  size: number,
): boolean {
  return mimeType in allowedMimeTypes(namespace) && size > 0 && size <= MAX_UPLOAD_BYTES[namespace];
}

export function buildStorageKey(
  namespace: UploadNamespace,
  mimeType: string,
  uuid: string = crypto.randomUUID(),
): string {
  const extension = allowedMimeTypes(namespace)[mimeType];
  if (!extension) {
    throw new Error(`Unsupported file type for ${namespace}: ${mimeType}`);
  }
  return `${namespace}/${uuid}.${extension}`;
}

const STORAGE_KEY_PATTERN =
  /^(photos|projects|college|thumbnails)\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.[a-z0-9]{2,5}$/;

export function isValidStorageKey(key: string, namespace?: StorageNamespace): boolean {
  if (!STORAGE_KEY_PATTERN.test(key)) return false;
  return namespace ? key.startsWith(`${namespace}/`) : true;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < MB) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * MB) return `${(bytes / MB).toFixed(1)} MB`;
  return `${(bytes / (1024 * MB)).toFixed(2)} GB`;
}
