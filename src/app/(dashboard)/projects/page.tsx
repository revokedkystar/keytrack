import { Folder } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { getProjects } from "@/lib/db/queries/projects";
import { STATUS_LABELS } from "@/lib/format";
import { PROJECT_FILTER_SCHEMA, PROJECT_STATUS_SCHEMA, type ProjectFilter } from "@/lib/validators";
import { NewProjectButton } from "@/components/projects/NewProjectButton";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { ProjectsSkeleton } from "@/components/projects/ProjectsSkeleton";
import { PageHeader } from "@/components/shell/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { SegmentedNav } from "@/components/ui/SegmentedNav";

export const metadata: Metadata = { title: "Projects" };

export default function ProjectsPage({ searchParams }: PageProps<"/projects">): React.ReactElement {
  return (
    <>
      <PageHeader
        title="Projects"
        description="Builds, files and logs, from first idea to archive."
        action={<NewProjectButton />}
      />
      <Suspense fallback={<ProjectsSkeleton />}>
        <ProjectsContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

function statusHref(status: ProjectFilter["status"]): string {
  return status === "all" ? "/projects" : `/projects?status=${status}`;
}

async function ProjectsContent({
  searchParams,
}: {
  searchParams: PageProps<"/projects">["searchParams"];
}): Promise<React.ReactElement> {
  const filter = PROJECT_FILTER_SCHEMA.parse(await searchParams);
  const projects = await getProjects(filter.status);

  return (
    <div className="flex flex-col gap-4">
      <SegmentedNav
        label="Filter by status"
        className="self-start"
        items={[
          { href: statusHref("all"), label: "All", isSelected: filter.status === "all" },
          ...PROJECT_STATUS_SCHEMA.options.map((status) => ({
            href: statusHref(status),
            label: STATUS_LABELS[status] ?? status,
            isSelected: filter.status === status,
          })),
        ]}
      />
      {projects.length === 0 ? (
        <EmptyState
          icon={Folder}
          title={
            filter.status === "all" ? "Keep every build in one place" : "Nothing with this status"
          }
          description="Add a project to collect its files, links and build log as it moves from idea to done."
          action={filter.status === "all" ? <NewProjectButton /> : undefined}
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <li key={project.id} className="flex">
              <ProjectCard project={project} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
