"use client";

import { createContext, use, useMemo, useState, type ReactNode } from "react";

type ShellState = {
  /** Title shown in the toolbar once the page's large title scrolls out of view. */
  compactTitle: string | null;
  setCompactTitle: (title: string | null) => void;
};

const ShellContext = createContext<ShellState | null>(null);

export function ShellProvider({ children }: { children: ReactNode }): React.ReactElement {
  const [compactTitle, setCompactTitle] = useState<string | null>(null);
  const value = useMemo(() => ({ compactTitle, setCompactTitle }), [compactTitle]);
  return <ShellContext value={value}>{children}</ShellContext>;
}

export function useShell(): ShellState {
  const state = use(ShellContext);
  if (!state) throw new Error("useShell must be used inside ShellProvider");
  return state;
}
