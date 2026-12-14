import { config } from "dotenv";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import { migrate as migratePostgres } from "drizzle-orm/postgres-js/migrator";
import { openDatabase } from "@/lib/db/client";

/*
 * Applies the SQL files in drizzle/ to Postgres or PGlite. drizzle-kit migrate cannot open a PGlite
 * folder from DATABASE_URL, so this uses Drizzle's runtime migrator, which records applied migrations
 * in the same drizzle.__drizzle_migrations table. Run: pnpm db:migrate
 */

config({ path: [".env.local", ".env"], quiet: true });

const MIGRATIONS = { migrationsFolder: "./drizzle" };

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local first.");

  const handle = openDatabase(url, 1);
  try {
    // Each migrator expects its own driver's database type; the handle says which one was opened.
    if (handle.kind === "pglite") {
      await migratePglite(handle.db as PgliteDatabase<Record<string, unknown>>, MIGRATIONS);
    } else {
      await migratePostgres(handle.db as PostgresJsDatabase<Record<string, unknown>>, MIGRATIONS);
    }
    process.stdout.write(`Migrations applied (${handle.kind}).\n`);
  } finally {
    await handle.close();
  }
}

main().catch((error: unknown) => {
  process.stderr.write(
    `Migration failed: ${error instanceof Error ? error.message : String(error)}\n`,
  );
  process.exitCode = 1;
});
