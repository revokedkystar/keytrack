import "server-only";
import { openDatabase, type Database } from "@/lib/db/client";
import { getEnv } from "@/lib/env";
import * as schema from "@/lib/db/schema";

export type { Database };
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

type GlobalWithDb = typeof globalThis & { __keytrackDb?: Database };

/**
 * One client per process. Dev hot reload re-evaluates modules, so the instance lives on globalThis
 * to avoid exhausting Postgres connections (and, with PGlite, to avoid opening the data folder
 * twice). Created lazily so builds never open a connection.
 */
export function getDb(): Database {
  const globalWithDb = globalThis as GlobalWithDb;
  globalWithDb.__keytrackDb ??= openDatabase(getEnv().DATABASE_URL, 5).db;
  return globalWithDb.__keytrackDb;
}

export { schema };
