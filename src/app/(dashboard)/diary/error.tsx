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
      title="The diary could not load"
      description="Your entries did not load. Check your connection, then try again."
      retry={retry}
    />
  );
}
