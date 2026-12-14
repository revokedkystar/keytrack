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
      title="Projects could not load"
      description="Your projects did not load. Check your connection, then try again."
      retry={retry}
    />
  );
}
