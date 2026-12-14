import "server-only";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getEnv } from "@/lib/env";
import { isValidStorageKey } from "@/lib/storage-keys";

/*
 * S3-compatible storage helpers (Cloudflare R2 in production, MinIO locally). Signed URLs are never
 * logged. Keys come only from buildStorageKey, so every helper re-checks the key shape.
 */

const PUT_EXPIRY_SECONDS = 5 * 60;
const GET_EXPIRY_SECONDS = 10 * 60;

type GlobalWithS3 = typeof globalThis & { __keytrackS3?: S3Client };

function getClient(): S3Client {
  const globalWithS3 = globalThis as GlobalWithS3;
  if (!globalWithS3.__keytrackS3) {
    const env = getEnv();
    globalWithS3.__keytrackS3 = new S3Client({
      region: env.S3_REGION,
      endpoint: env.S3_ENDPOINT,
      // MinIO needs path-style addressing; R2 accepts both.
      forcePathStyle: true,
      credentials: { accessKeyId: env.S3_ACCESS_KEY_ID, secretAccessKey: env.S3_SECRET_ACCESS_KEY },
    });
  }
  return globalWithS3.__keytrackS3;
}

function assertKey(key: string): void {
  if (!isValidStorageKey(key))
    throw new Error("Refusing to touch a storage key outside the namespaces.");
}

export async function presignPut(key: string, contentType: string, size: number): Promise<string> {
  assertKey(key);
  const command = new PutObjectCommand({
    Bucket: getEnv().S3_BUCKET,
    Key: key,
    ContentType: contentType,
    ContentLength: size,
  });
  return getSignedUrl(getClient(), command, { expiresIn: PUT_EXPIRY_SECONDS });
}

export async function presignGet(key: string, downloadName?: string): Promise<string> {
  assertKey(key);
  const command = new GetObjectCommand({
    Bucket: getEnv().S3_BUCKET,
    Key: key,
    ResponseContentDisposition: downloadName
      ? `attachment; filename*=UTF-8''${encodeURIComponent(downloadName)}`
      : undefined,
  });
  return getSignedUrl(getClient(), command, { expiresIn: GET_EXPIRY_SECONDS });
}

/** Confirms the browser upload actually landed before metadata is registered. */
export async function objectExists(key: string): Promise<boolean> {
  assertKey(key);
  try {
    await getClient().send(new HeadObjectCommand({ Bucket: getEnv().S3_BUCKET, Key: key }));
    return true;
  } catch {
    return false;
  }
}

export async function deleteObject(key: string): Promise<void> {
  assertKey(key);
  await getClient().send(new DeleteObjectCommand({ Bucket: getEnv().S3_BUCKET, Key: key }));
}

export function publicUrlFor(key: string): string {
  assertKey(key);
  return `${getEnv().S3_PUBLIC_BASE_URL}/${key}`;
}
