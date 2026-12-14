"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { createCollegeItem, updateCollegeItem } from "@/actions/college.actions";
import { COLLEGE_KIND_LABELS, COLLEGE_STATUS_LABELS, todayDayKey } from "@/lib/format";
import type { FieldErrors } from "@/lib/result";
import {
  COLLEGE_KINDS,
  COLLEGE_STATUSES,
  type CollegeKind,
  type CollegeStatus,
} from "@/lib/validators";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea, describedBy } from "@/components/ui/Field";

export type CollegeFormValues = {
  id?: string;
  module: string;
  title: string;
  kind: CollegeKind;
  itemDate: string;
  status: CollegeStatus;
  grade: string;
  notesMd: string;
};

export function emptyCollegeValues(): CollegeFormValues {
  return {
    module: "",
    title: "",
    kind: "assignment",
    itemDate: todayDayKey(),
    status: "not_started",
    grade: "",
    notesMd: "",
  };
}

type CollegeItemFormProps = {
  initialValues: CollegeFormValues;
  /** Module names already in use, offered as suggestions. */
  modules: string[];
  onDone: () => void;
};

const DATE_HINT = "The due date, or the date you handed it in";

export function CollegeItemForm({
  initialValues,
  modules,
  onDone,
}: CollegeItemFormProps): React.ReactElement {
  const router = useRouter();
  const formId = useId();
  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const isEditing = Boolean(values.id);

  function update<K extends keyof CollegeFormValues>(key: K, value: CollegeFormValues[K]): void {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function submit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    startTransition(async () => {
      const result = isEditing ? await updateCollegeItem(values) : await createCollegeItem(values);
      if (!result.ok) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      onDone();
      // A new item opens straight away so files can be attached to it.
      if (!isEditing) router.push(`/college/${result.data.id}`);
    });
  }

  const id = (name: string): string => `${formId}-${name}`;

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <Field label="Module or unit" htmlFor={id("module")} error={fieldErrors.module}>
        <Input
          id={id("module")}
          value={values.module}
          onChange={(event) => update("module", event.target.value)}
          list={id("modules")}
          placeholder="Unit 4: Electrical principles"
          aria-invalid={Boolean(fieldErrors.module)}
          aria-describedby={describedBy(id("module"), fieldErrors.module)}
        />
        <datalist id={id("modules")}>
          {modules.map((module) => (
            <option key={module} value={module} />
          ))}
        </datalist>
      </Field>
      <Field label="Title" htmlFor={id("title")} error={fieldErrors.title}>
        <Input
          id={id("title")}
          value={values.title}
          onChange={(event) => update("title", event.target.value)}
          placeholder="Assignment 2: Three-phase supplies"
          aria-invalid={Boolean(fieldErrors.title)}
          aria-describedby={describedBy(id("title"), fieldErrors.title)}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Type" htmlFor={id("kind")}>
          <Select
            id={id("kind")}
            value={values.kind}
            onChange={(event) => update("kind", event.target.value as CollegeKind)}
          >
            {COLLEGE_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {COLLEGE_KIND_LABELS[kind]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Status" htmlFor={id("status")}>
          <Select
            id={id("status")}
            value={values.status}
            onChange={(event) => update("status", event.target.value as CollegeStatus)}
          >
            {COLLEGE_STATUSES.map((status) => (
              <option key={status} value={status}>
                {COLLEGE_STATUS_LABELS[status]}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date" htmlFor={id("date")} error={fieldErrors.itemDate} hint={DATE_HINT}>
          <Input
            id={id("date")}
            type="date"
            value={values.itemDate}
            onChange={(event) => update("itemDate", event.target.value)}
            aria-invalid={Boolean(fieldErrors.itemDate)}
            aria-describedby={describedBy(id("date"), fieldErrors.itemDate, DATE_HINT)}
          />
        </Field>
        <Field label="Grade" htmlFor={id("grade")} error={fieldErrors.grade} hint="Optional">
          <Input
            id={id("grade")}
            value={values.grade}
            onChange={(event) => update("grade", event.target.value)}
            placeholder="Merit"
            aria-invalid={Boolean(fieldErrors.grade)}
            aria-describedby={describedBy(id("grade"), fieldErrors.grade, "Optional")}
          />
        </Field>
      </div>
      <Field label="Notes" htmlFor={id("notes")} hint="Markdown" error={fieldErrors.notesMd}>
        <Textarea
          id={id("notes")}
          rows={6}
          value={values.notesMd}
          onChange={(event) => update("notesMd", event.target.value)}
          placeholder="Brief, feedback, or what to revise"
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
          {isPending ? "Saving" : isEditing ? "Save changes" : "Add item"}
        </Button>
      </div>
    </form>
  );
}
