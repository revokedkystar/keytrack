import { isAllowedUpload, MAX_UPLOAD_BYTES, type UploadNamespace } from "@/lib/storage-keys";

/*
 * Browser side of the direct-to-storage flow: ask /api/upload/presign for a PUT URL, then send the
 * file straight to R2/MinIO. Files never pass through a Next.js route body. Signed URLs stay in
 * memory and are never logged.
 */

export type UploadOutcome = { ok: true; key: string } | { ok: false; error: string };

type PresignResponse =
  { ok: true; data: { key: string; url: string } } | { ok: false; error: string };

export function preflightError(namespace: UploadNamespace, file: File): string | null {
  if (isAllowedUpload(namespace, file.type || "application/octet-stream", file.size)) return null;
  if (file.size > MAX_UPLOAD_BYTES[namespace]) {
    return `${file.name} is over ${Math.round(MAX_UPLOAD_BYTES[namespace] / (1024 * 1024))} MB.`;
  }
  return `${file.name} is not a supported file type.`;
}

function putWithProgress(
  url: string,
  file: File,
  contentType: string,
  onProgress: (ratio: number) => void,
): Promise<boolean> {
  return new Promise((resolve) => {
    const request = new XMLHttpRequest();
    request.open("PUT", url);
    request.setRequestHeader("Content-Type", contentType);
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    request.onload = () => resolve(request.status >= 200 && request.status < 300);
    request.onerror = () => resolve(false);
    request.send(file);
  });
}

export async function uploadToStorage(
  namespace: UploadNamespace,
  file: File,
  onProgress: (ratio: number) => void,
): Promise<UploadOutcome> {
  const contentType = file.type || "application/octet-stream";
  const preflight = preflightError(namespace, file);
  if (preflight) return { ok: false, error: preflight };

  let presign: PresignResponse;
  try {
    const response = await fetch("/api/upload/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ namespace, contentType, size: file.size }),
    });
    presign = (await response.json()) as PresignResponse;
  } catch {
    return { ok: false, error: "Could not reach the server. Check your connection and try again." };
  }
  if (!presign.ok) return { ok: false, error: presign.error };

  const isUploaded = await putWithProgress(presign.data.url, file, contentType, onProgress);
  if (!isUploaded) return { ok: false, error: `${file.name} did not upload. Try again.` };
  onProgress(1);
  return { ok: true, key: presign.data.key };
}

/** Width and height for layout hints; null when the browser cannot decode the format (e.g. HEIC). */
export async function readImageSize(file: File): Promise<{ width: number; height: number } | null> {
  if (!file.type.startsWith("image/")) return null;
  try {
    const bitmap = await createImageBitmap(file);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    return null;
  }
}

export function titleFromFileName(name: string): string {
  const base = name
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .trim();
  return (base || "Untitled").slice(0, 160);
}
