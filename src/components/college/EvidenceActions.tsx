"use client";

import { Pencil, Trash } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteEvidence } from "@/actions/evidence.actions";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { ICON_PROPS } from "@/components/ui/icon";
import { Modal } from "@/components/ui/Modal";
import { EvidenceForm, type EvidenceFormValues } from "@/components/college/EvidenceForm";

type EvidenceActionsProps = {
  evidence: EvidenceFormValues & { id: string };
  modules: string[];
};

export function EvidenceActions({ evidence, modules }: EvidenceActionsProps): React.ReactElement {
  const router = useRouter();
  const [sheet, setSheet] = useState<"edit" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function remove(): void {
    startTransition(async () => {
      const result = await deleteEvidence({ id: evidence.id });
      if (result.ok) router.replace("/college/evidence");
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
        aria-label="Delete evidence"
        onClick={() => setSheet("delete")}
      >
        <Trash {...ICON_PROPS} aria-hidden />
      </Button>
      <Modal
        isOpen={sheet === "edit"}
        onClose={() => setSheet(null)}
        title="Edit evidence"
        size="wide"
      >
        {sheet === "edit" ? (
          <EvidenceForm initialValues={evidence} modules={modules} onDone={() => setSheet(null)} />
        ) : null}
      </Modal>
      <ConfirmDialog
        isOpen={sheet === "delete"}
        title="Delete this evidence?"
        description="Its photos and files are removed from storage as well. It is not removed from OneFile."
        confirmLabel="Delete evidence"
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
