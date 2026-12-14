import { jsonError, jsonOk, parseJsonBody, rateLimitOr429 } from "@/lib/http";
import { presignPut } from "@/lib/storage";
import { buildStorageKey } from "@/lib/storage-keys";
import { PRESIGN_SCHEMA } from "@/lib/validators";

/**
 * Issues a short-lived PUT URL so the browser uploads straight to storage. MIME type and size are
 * validated here and bound into the signature, so the client cannot swap the file afterwards.
 */
export async function POST(request: Request): Promise<Response> {
  const limited = await rateLimitOr429("presign");
  if (limited) return limited;

  const body = await parseJsonBody(request, PRESIGN_SCHEMA);
  if (!body.ok) return body.response;

  const { namespace, contentType, size } = body.data;
  const key = buildStorageKey(namespace, contentType);
  try {
    const url = await presignPut(key, contentType, size);
    return jsonOk({ key, url });
  } catch {
    return jsonError("Storage is not reachable right now. Try again in a moment.", 503);
  }
}
