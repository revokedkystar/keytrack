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
      title="This project could not load"
      description="The project did not load. Check your connection, then try again."
      retry={retry}
    />
  );
}
