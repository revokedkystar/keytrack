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
      title="College work could not load"
      description="Your college work did not load. Check your connection, then try again."
      retry={retry}
    />
  );
}
