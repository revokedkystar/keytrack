import type { ReactNode } from "react";
import { LargeTitle } from "@/components/shell/LargeTitle";

type PageHeaderProps = {
  title: string;
  description: string;
  /** Primary action at the trailing edge (CLAUDE.md page header rule). */
  action?: ReactNode;
};

export function PageHeader({ title, description, action }: PageHeaderProps): React.ReactElement {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3 pt-4 pb-6 md:pt-8">
      <div className="min-w-0">
        <LargeTitle title={title} />
        <p className="mt-1 text-subheadline text-label-secondary">{description}</p>
      </div>
      {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
    </header>
  );
}
