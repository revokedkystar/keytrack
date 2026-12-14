import "server-only";
import { sql } from "drizzle-orm";
import type { Transaction } from "@/lib/db";

/**
 * Recomputes every running count of entries in one statement. Called inside the same transaction as each
 * create, edit or delete so cumulative_total is never stale (CLAUDE.md data rules). Only rows whose
 * total changed are written.
 */
export async function recomputeCumulativeTotals(tx: Transaction): Promise<void> {
  await tx.execute(sql`
    UPDATE progress_logs AS p
    SET cumulative_total = s.running
    FROM (
      SELECT id, ROW_NUMBER() OVER (ORDER BY date, created_at, id) AS running
      FROM progress_logs
    ) AS s
    WHERE p.id = s.id AND p.cumulative_total IS DISTINCT FROM s.running
  `);
}
