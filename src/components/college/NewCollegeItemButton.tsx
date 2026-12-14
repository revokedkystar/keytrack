"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ICON_PROPS } from "@/components/ui/icon";
import { Modal } from "@/components/ui/Modal";
import { CollegeItemForm, emptyCollegeValues } from "@/components/college/CollegeItemForm";

export function NewCollegeItemButton({ modules }: { modules: string[] }): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button
        variant="filled"
        icon={<Plus {...ICON_PROPS} aria-hidden />}
        onClick={() => setIsOpen(true)}
      >
        Add item
      </Button>
      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="New college item" size="wide">
        {isOpen ? (
          <CollegeItemForm
            initialValues={emptyCollegeValues()}
            modules={modules}
            onDone={() => setIsOpen(false)}
          />
        ) : null}
      </Modal>
    </>
  );
}
