import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { getDiaryEntry } from "@/lib/db/queries/diary";
import { DiaryEditor } from "@/components/diary/DiaryEditor";
import { DiaryEditorSkeleton } from "@/components/diary/DiarySkeleton";

export const metadata: Metadata = { title: "Diary entry" };

export default function DiaryEntryPage({ params }: PageProps<"/diary/[id]">): React.ReactElement {
  return (
    <Suspense fallback={<DiaryEditorSkeleton />}>
      <DiaryEntry params={params} />
    </Suspense>
  );
}

async function DiaryEntry({
  params,
}: {
  params: PageProps<"/diary/[id]">["params"];
}): Promise<React.ReactElement> {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const entry = await getDiaryEntry(id);
  if (!entry) notFound();
  // Keyed by id so switching entries resets editor state.
  return <DiaryEditor key={entry.id} entry={entry} />;
}
