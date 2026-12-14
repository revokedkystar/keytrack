"use client";

import { SquarePen } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createDiaryEntry } from "@/actions/diary.actions";
import { todayDayKey } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { ICON_PROPS } from "@/components/ui/icon";

/** Creates an empty entry and opens it, the way Notes does. */
export function NewEntryButton(): React.ReactElement {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function create(): void {
    startTransition(async () => {
      const result = await createDiaryEntry({
        entryDate: todayDayKey(),
        title: "New entry",
        contentMd: "",
        tags: [],
        isPinned: false,
      });
      if (result.ok) router.push(`/diary/${result.data.id}`);
      else setError(result.error);
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Button
        variant="filled"
        icon={<SquarePen {...ICON_PROPS} aria-hidden />}
        onClick={create}
        disabled={isPending}
      >
        {isPending ? "Creating" : "New entry"}
      </Button>
      {error ? (
        <p role="alert" className="text-footnote text-accent-text">
          {error}
        </p>
      ) : null}
    </div>
  );
}
