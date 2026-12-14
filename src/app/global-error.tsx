"use client";

import "./globals.css";

export default function GlobalError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}): React.ReactElement {
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-canvas px-6 text-center text-label">
        <h1 className="text-title">keytrack could not load</h1>
        <p className="max-w-sm text-subheadline text-label-secondary">
          Something failed before the page could start. Reload to try again.
        </p>
        <button
          type="button"
          onClick={retry}
          className="mt-2 h-control press rounded-control bg-accent-tint px-4 font-semibold text-accent-text"
        >
          Try again
        </button>
      </body>
    </html>
  );
}
