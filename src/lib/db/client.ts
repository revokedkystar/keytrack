import { mkdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { drizzle as drizzlePostgres } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/lib/db/schema";

/*
 * Opens either a real Postgres connection or PGlite (Postgres compiled to WebAssembly, running inside
 * Node). PGlite lets local development run with nothing installed: DATABASE_URL=pglite:./.data/pglite
 * keeps the data in that folder. Not server-only, because the migrate script uses it too.
 */

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

export type DatabaseHandle = {
  db: Database;
  kind: "postgres" | "pglite";
  close: () => Promise<void>;
};

const PGLITE_PREFIX = "pglite:";
const DEFAULT_PGLITE_DIR = "./.data/pglite";

export function isPgliteUrl(url: string): boolean {
  return url.startsWith(PGLITE_PREFIX);
}

/** "pglite:./.data/pglite" and "pglite://./.data/pglite" both mean the folder ./.data/pglite. */
export function pgliteDataDir(url: string): string {
  const dir = url.slice(PGLITE_PREFIX.length).replace(/^\/\//, "");
  return dir || DEFAULT_PGLITE_DIR;
}

export function openDatabase(url: string, maxConnections: number): DatabaseHandle {
  if (isPgliteUrl(url)) {
    const dataDir = pgliteDataDir(url);
    // PGlite creates its own folder but not missing parents, which a fresh clone has no .data/ for.
    if (!dataDir.includes("://")) mkdirSync(dataDir, { recursive: true });
    const client = new PGlite(dataDir);
    return {
      db: drizzlePglite(client, { schema, casing: "snake_case" }),
      kind: "pglite",
      close: () => client.close(),
    };
  }
  const client = postgres(url, { max: maxConnections, prepare: false });
  return {
    db: drizzlePostgres(client, { schema, casing: "snake_case" }),
    kind: "postgres",
    close: () => client.end(),
  };
}
