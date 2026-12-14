import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { getDiaryList, getDiaryTags } from "@/lib/db/queries/diary";
import { DiaryPanes } from "@/components/diary/DiaryPanes";
import { DiaryListSkeleton } from "@/components/diary/DiarySkeleton";
import { EntryFeed } from "@/components/diary/EntryFeed";
import { NewEntryButton } from "@/components/diary/NewEntryButton";
import { PageHeader } from "@/components/shell/PageHeader";

export const metadata: Metadata = { title: "Diary" };

export default function DiaryLayout({ children }: LayoutProps<"/diary">): React.ReactElement {
  return (
    <DiaryPanes
      header={
        <PageHeader
          title="Diary"
          description="Rough notes and reflections, newest first."
          action={<NewEntryButton />}
        />
      }
      list={
        <Suspense fallback={<DiaryListSkeleton />}>
          <DiaryList />
        </Suspense>
      }
    >
      {children}
    </DiaryPanes>
  );
}

async function DiaryList(): Promise<React.ReactElement> {
  // Read at request time; the cached queries are invalidated by tag after each write.
  await connection();
  const [entries, tags] = await Promise.all([getDiaryList(), getDiaryTags()]);
  return <EntryFeed entries={entries} tags={tags} />;
}
