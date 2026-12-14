import { NotebookPen } from "lucide-react";
import { Suspense } from "react";
import { connection } from "next/server";
import { getDiaryCount } from "@/lib/db/queries/diary";
import { NewEntryButton } from "@/components/diary/NewEntryButton";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";

export default function DiaryIndexPage(): React.ReactElement {
  return (
    <Suspense fallback={<Skeleton className="h-64 rounded-panel" />}>
      <DiaryIndex />
    </Suspense>
  );
}

async function DiaryIndex(): Promise<React.ReactElement> {
  await connection();
  const count = await getDiaryCount();
  if (count === 0) {
    return (
      <EmptyState
        icon={NotebookPen}
        title="Start your diary"
        description="Capture rough notes as they happen, then polish them later. Entries save as you type."
        action={<NewEntryButton />}
      />
    );
  }
  return (
    <EmptyState
      icon={NotebookPen}
      title="Select an entry"
      description="Choose an entry from the list to read or edit it, or start a new one."
    />
  );
}
