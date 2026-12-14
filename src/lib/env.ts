import "server-only";
import { z } from "zod";

const ENV_SCHEMA = z.object({
  DATABASE_URL: z
    .string()
    .regex(
      /^(postgres(ql)?:\/\/|pglite:)/,
      "DATABASE_URL must be a postgres:// URL or pglite:<folder> for local development",
    ),
  S3_ENDPOINT: z.url(),
  S3_REGION: z.string().min(1).default("auto"),
  S3_BUCKET: z.string().min(1),
  S3_ACCESS_KEY_ID: z.string().min(1),
  S3_SECRET_ACCESS_KEY: z.string().min(1),
  S3_PUBLIC_BASE_URL: z.url(),
  NEXT_PUBLIC_BASE_URL: z.url(),
});

export type Env = z.infer<typeof ENV_SCHEMA>;

let cached: Env | undefined;

/**
 * Parsed lazily so `next build` can import server modules without a full runtime env,
 * while any request that actually needs configuration fails with a readable message.
 */
export function getEnv(): Env {
  if (cached) return cached;
  const parsed = ENV_SCHEMA.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(
      `Invalid environment configuration. Check .env.local against .env.example. ${issues}`,
    );
  }
  cached = parsed.data;
  return cached;
}
