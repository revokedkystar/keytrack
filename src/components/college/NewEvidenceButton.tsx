"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ICON_PROPS } from "@/components/ui/icon";
import { Modal } from "@/components/ui/Modal";
import { EvidenceForm, emptyEvidenceValues } from "@/components/college/EvidenceForm";

export function NewEvidenceButton({ modules }: { modules: string[] }): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button
        variant="filled"
        icon={<Plus {...ICON_PROPS} aria-hidden />}
        onClick={() => setIsOpen(true)}
      >
        Add evidence
      </Button>
      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="New evidence" size="wide">
        {isOpen ? (
          <EvidenceForm
            initialValues={emptyEvidenceValues()}
            modules={modules}
            onDone={() => setIsOpen(false)}
          />
        ) : null}
      </Modal>
    </>
  );
}
