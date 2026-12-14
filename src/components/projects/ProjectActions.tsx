"use client";

import { Pencil, Trash } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteProject } from "@/actions/project.actions";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ICON_PROPS } from "@/components/ui/icon";
import { Modal } from "@/components/ui/Modal";
import { ProjectForm, type ProjectFormValues } from "@/components/projects/ProjectForm";

export function ProjectActions({
  project,
}: {
  project: ProjectFormValues & { id: string };
}): React.ReactElement {
  const router = useRouter();
  const [sheet, setSheet] = useState<"edit" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function remove(): void {
    startTransition(async () => {
      const result = await deleteProject({ id: project.id });
      if (result.ok) router.replace("/projects");
      else setError(result.error);
    });
  }

  return (
    <>
      <Button
        variant="gray"
        icon={<Pencil {...ICON_PROPS} size={16} aria-hidden />}
        onClick={() => setSheet("edit")}
      >
        Edit
      </Button>
      <Button
        variant="destructive"
        size="icon"
        aria-label="Delete project"
        onClick={() => setSheet("delete")}
      >
        <Trash {...ICON_PROPS} aria-hidden />
      </Button>
      <Modal
        isOpen={sheet === "edit"}
        onClose={() => setSheet(null)}
        title="Edit project"
        size="wide"
      >
        {sheet === "edit" ? (
          <ProjectForm initialValues={project} onDone={() => setSheet(null)} />
        ) : null}
      </Modal>
      <ConfirmDialog
        isOpen={sheet === "delete"}
        title="Delete this project?"
        description="Its files are removed from storage as well."
        confirmLabel="Delete project"
        isPending={isPending}
        error={error}
        onConfirm={remove}
        onClose={() => {
          setSheet(null);
          setError(null);
        }}
      />
    </>
  );
}
