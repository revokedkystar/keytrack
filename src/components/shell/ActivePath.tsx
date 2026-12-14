"use client";

import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";

function PathReader({ render }: { render: (pathname: string | null) => ReactNode }): ReactNode {
  return render(usePathname());
}

/**
 * The pathname is runtime data under cacheComponents, so it is read behind a boundary. The fallback
 * renders the same markup with nothing selected, which keeps the shell in the static prerender.
 */
export function ActivePath({
  render,
}: {
  render: (pathname: string | null) => ReactNode;
}): React.ReactElement {
  return (
    <Suspense fallback={render(null)}>
      <PathReader render={render} />
    </Suspense>
  );
}
