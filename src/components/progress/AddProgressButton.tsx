"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ICON_PROPS } from "@/components/ui/icon";
import { Modal } from "@/components/ui/Modal";
import { ProgressLogForm, emptyProgressValues } from "@/components/progress/ProgressLogForm";

export function AddProgressButton(): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button
        variant="filled"
        icon={<Plus {...ICON_PROPS} aria-hidden />}
        onClick={() => setIsOpen(true)}
      >
        Add entry
      </Button>
      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Add progress entry"
        description="Log time or effort toward a goal."
      >
        {isOpen ? (
          <ProgressLogForm initialValues={emptyProgressValues()} onDone={() => setIsOpen(false)} />
        ) : null}
      </Modal>
    </>
  );
}
