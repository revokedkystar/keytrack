"use client";

import { useEffect, useRef } from "react";
import { useShell } from "@/components/shell/ShellContext";

/**
 * iOS large title. When it scrolls under the toolbar, the toolbar shows the compact title instead.
 * An IntersectionObserver avoids scroll listeners entirely.
 */
export function LargeTitle({ title }: { title: string }): React.ReactElement {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const { setCompactTitle } = useShell();

  useEffect(() => {
    const heading = headingRef.current;
    if (!heading) return;
    const observer = new IntersectionObserver(
      ([entry]) => setCompactTitle(entry && !entry.isIntersecting ? title : null),
      { rootMargin: "-56px 0px 0px 0px", threshold: 0 },
    );
    observer.observe(heading);
    return () => {
      observer.disconnect();
      setCompactTitle(null);
    };
  }, [title, setCompactTitle]);

  return (
    <h1 ref={headingRef} className="text-large-title text-label">
      {title}
    </h1>
  );
}
