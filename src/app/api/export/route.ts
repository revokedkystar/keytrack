import { getDb } from "@/lib/db";
import { EXPORTABLE_TABLES } from "@/lib/db/schema";
import { toJsonSafe, toMarkdown, type ExportBundle } from "@/lib/export-format";

/** Backup of every record. ?format=json (default) or ?format=md. */
export async function GET(request: Request): Promise<Response> {
  const format = new URL(request.url).searchParams.get("format") === "md" ? "md" : "json";
  const db = getDb();
  const bundle: ExportBundle = {};
  for (const [name, table] of Object.entries(EXPORTABLE_TABLES)) {
    bundle[name] = await db.select().from(table);
  }

  const exportedAt = new Date();
  const stamp = exportedAt.toISOString().slice(0, 10);
  const headers = { "Cache-Control": "no-store" };

  if (format === "md") {
    return new Response(toMarkdown(bundle, exportedAt), {
      headers: {
        ...headers,
        "Content-Type": "text/markdown; charset=utf-8",
        "Content-Disposition": `attachment; filename="keytrack-${stamp}.md"`,
      },
    });
  }
  return new Response(
    JSON.stringify({ exportedAt: exportedAt.toISOString(), ...toJsonSafe(bundle) }, null, 2),
    {
      headers: {
        ...headers,
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="keytrack-${stamp}.json"`,
      },
    },
  );
}
