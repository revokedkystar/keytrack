"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { createEvidence, updateEvidence } from "@/actions/evidence.actions";
import { parseCriteriaList, parseDurationMinutes } from "@/lib/evidence-import";
import { todayDayKey } from "@/lib/format";
import type { FieldErrors } from "@/lib/result";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea, describedBy } from "@/components/ui/Field";

export type EvidenceFormValues = {
  id?: string;
  title: string;
  evidenceDate: string;
  module: string;
  externalRef: string;
  /** Comma separated, as typed. */
  criteria: string;
  /** Hours as typed, e.g. "1.5" or "1:30". */
  hours: string;
  descriptionMd: string;
  /** Imported entries keep OneFile's reference so a re-import still matches them. */
  isImported?: boolean;
};

export function emptyEvidenceValues(): EvidenceFormValues {
  return {
    title: "",
    evidenceDate: todayDayKey(),
    module: "",
    externalRef: "",
    criteria: "",
    hours: "",
    descriptionMd: "",
  };
}

type EvidenceFormProps = {
  initialValues: EvidenceFormValues;
  modules: string[];
  onDone: () => void;
};

const HOURS_HINT = "Optional. 1.5, 1:30 or 90 min";
const CRITERIA_HINT = "Separate with commas, e.g. K3, S5, B1";

export function EvidenceForm({
  initialValues,
  modules,
  onDone,
}: EvidenceFormProps): React.ReactElement {
  const router = useRouter();
  const formId = useId();
  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const isEditing = Boolean(values.id);

  function update<K extends keyof EvidenceFormValues>(key: K, value: EvidenceFormValues[K]): void {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function submit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const offTheJobMinutes = parseDurationMinutes(values.hours);
    if (values.hours.trim() && offTheJobMinutes === null) {
      setFieldErrors({ offTheJobMinutes: "Enter hours as 1.5, 1:30 or 90 min." });
      return;
    }
    const payload = {
      id: values.id,
      title: values.title,
      evidenceDate: values.evidenceDate,
      module: values.module,
      externalRef: values.externalRef,
      criteria: parseCriteriaList(values.criteria),
      offTheJobMinutes,
      descriptionMd: values.descriptionMd,
    };
    startTransition(async () => {
      const result = isEditing ? await updateEvidence(payload) : await createEvidence(payload);
      if (!result.ok) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      onDone();
      // A new entry opens straight away so photos can be added to it.
      if (!isEditing) router.push(`/college/evidence/${result.data.id}`);
    });
  }

  const id = (name: string): string => `${formId}-${name}`;

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <Field label="Title" htmlFor={id("title")} error={fieldErrors.title}>
        <Input
          id={id("title")}
          value={values.title}
          onChange={(event) => update("title", event.target.value)}
          placeholder="Installed and tested a ring final circuit"
          aria-invalid={Boolean(fieldErrors.title)}
          aria-describedby={describedBy(id("title"), fieldErrors.title)}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date" htmlFor={id("date")} error={fieldErrors.evidenceDate}>
          <Input
            id={id("date")}
            type="date"
            value={values.evidenceDate}
            onChange={(event) => update("evidenceDate", event.target.value)}
            aria-invalid={Boolean(fieldErrors.evidenceDate)}
            aria-describedby={describedBy(id("date"), fieldErrors.evidenceDate)}
          />
        </Field>
        <Field
          label="Off-the-job hours"
          htmlFor={id("hours")}
          error={fieldErrors.offTheJobMinutes}
          hint={HOURS_HINT}
        >
          <Input
            id={id("hours")}
            inputMode="decimal"
            value={values.hours}
            onChange={(event) => update("hours", event.target.value)}
            placeholder="1.5"
            aria-invalid={Boolean(fieldErrors.offTheJobMinutes)}
            aria-describedby={describedBy(id("hours"), fieldErrors.offTheJobMinutes, HOURS_HINT)}
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Module or unit"
          htmlFor={id("module")}
          error={fieldErrors.module}
          hint="Optional"
        >
          <Input
            id={id("module")}
            value={values.module}
            onChange={(event) => update("module", event.target.value)}
            list={id("modules")}
            aria-invalid={Boolean(fieldErrors.module)}
            aria-describedby={describedBy(id("module"), fieldErrors.module, "Optional")}
          />
          <datalist id={id("modules")}>
            {modules.map((module) => (
              <option key={module} value={module} />
            ))}
          </datalist>
        </Field>
        <Field
          label="OneFile reference"
          htmlFor={id("ref")}
          error={fieldErrors.externalRef}
          hint={values.isImported ? "Set by the import" : "Optional"}
        >
          <Input
            id={id("ref")}
            value={values.externalRef}
            onChange={(event) => update("externalRef", event.target.value)}
            readOnly={values.isImported}
            aria-invalid={Boolean(fieldErrors.externalRef)}
            aria-describedby={describedBy(
              id("ref"),
              fieldErrors.externalRef,
              values.isImported ? "Set by the import" : "Optional",
            )}
          />
        </Field>
      </div>
      <Field
        label="Criteria or KSBs"
        htmlFor={id("criteria")}
        error={fieldErrors.criteria}
        hint={CRITERIA_HINT}
      >
        <Input
          id={id("criteria")}
          value={values.criteria}
          onChange={(event) => update("criteria", event.target.value)}
          aria-invalid={Boolean(fieldErrors.criteria)}
          aria-describedby={describedBy(id("criteria"), fieldErrors.criteria, CRITERIA_HINT)}
        />
      </Field>
      <Field
        label="Description"
        htmlFor={id("description")}
        hint="Markdown"
        error={fieldErrors.descriptionMd}
      >
        <Textarea
          id={id("description")}
          rows={6}
          value={values.descriptionMd}
          onChange={(event) => update("descriptionMd", event.target.value)}
          placeholder="What you did, how you did it, and what it shows"
        />
      </Field>
      {formError ? (
        <p role="alert" className="text-footnote text-accent-text">
          {formError}
        </p>
      ) : null}
      <div className="flex justify-end gap-2">
        <Button variant="gray" onClick={onDone} disabled={isPending}>
          Cancel
        </Button>
        <Button type="submit" variant="filled" disabled={isPending}>
          {isPending ? "Saving" : isEditing ? "Save changes" : "Add evidence"}
        </Button>
      </div>
    </form>
  );
}
