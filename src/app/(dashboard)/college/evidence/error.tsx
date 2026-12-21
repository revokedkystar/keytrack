"use client";

import { ErrorState } from "@/components/ui/ErrorState";

export default function SegmentError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}): React.ReactElement {
  return (
    <ErrorState
      title="Evidence could not load"
      description="Your evidence did not load. Check your connection, then try again."
      retry={retry}
    />
  );
}
