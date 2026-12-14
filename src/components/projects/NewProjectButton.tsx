"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ICON_PROPS } from "@/components/ui/icon";
import { Modal } from "@/components/ui/Modal";
import { EMPTY_PROJECT, ProjectForm } from "@/components/projects/ProjectForm";

export function NewProjectButton(): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button
        variant="filled"
        icon={<Plus {...ICON_PROPS} aria-hidden />}
        onClick={() => setIsOpen(true)}
      >
        New project
      </Button>
      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="New project" size="wide">
        {isOpen ? (
          <ProjectForm initialValues={EMPTY_PROJECT} onDone={() => setIsOpen(false)} />
        ) : null}
      </Modal>
    </>
  );
}
