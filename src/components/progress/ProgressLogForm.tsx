"use client";

import { useId, useState, useTransition } from "react";
import { createProgressLog, updateProgressLog } from "@/actions/progress.actions";
import { CATEGORY_LABELS, todayDayKey } from "@/lib/format";
import type { FieldErrors } from "@/lib/result";
import { PROGRESS_CATEGORIES, parseTagList, type ProgressCategory } from "@/lib/validators";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea, describedBy } from "@/components/ui/Field";
import { Toggle } from "@/components/ui/Toggle";

export type ProgressFormValues = {
  id?: string;
  date: string;
  category: ProgressCategory;
  title: string;
  /** Comma-separated in the form, sent as a list. */
  skills: string;
  isMilestone: boolean;
  notes: string;
};

export function emptyProgressValues(): ProgressFormValues {
  return {
    date: todayDayKey(),
    category: "work",
    title: "",
    skills: "",
    isMilestone: false,
    notes: "",
  };
}

type ProgressLogFormProps = {
  initialValues: ProgressFormValues;
  onDone: () => void;
  onDelete?: () => void;
};

export function ProgressLogForm({
  initialValues,
  onDone,
  onDelete,
}: ProgressLogFormProps): React.ReactElement {
  const formId = useId();
  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const isEditing = Boolean(values.id);

  function update<K extends keyof ProgressFormValues>(key: K, value: ProgressFormValues[K]): void {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function submit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    startTransition(async () => {
      const payload = { ...values, skills: parseTagList(values.skills) };
      const result = isEditing
        ? await updateProgressLog(payload)
        : await createProgressLog(payload);
      if (result.ok) {
        onDone();
        return;
      }
      setFormError(result.error);
      setFieldErrors(result.fieldErrors ?? {});
    });
  }

  const ids = {
    date: `${formId}-date`,
    category: `${formId}-category`,
    title: `${formId}-title`,
    skills: `${formId}-skills`,
    notes: `${formId}-notes`,
    milestone: `${formId}-milestone`,
  };

  // Skill errors arrive keyed by position (skills.0), so show the first one on the field.
  const skillsError = Object.entries(fieldErrors).find(([key]) => key.startsWith("skills"))?.[1];
  const skillsHint = "Separate with commas, for example: soldering, fault-finding";

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
      <Field label="Title" htmlFor={ids.title} error={fieldErrors.title}>
        <Input
          id={ids.title}
          value={values.title}
          onChange={(event) => update("title", event.target.value)}
          placeholder="Replaced a faulty sensor on the packing line"
          required
          aria-invalid={Boolean(fieldErrors.title)}
          aria-describedby={describedBy(ids.title, fieldErrors.title)}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Date" htmlFor={ids.date} error={fieldErrors.date}>
          <Input
            id={ids.date}
            type="date"
            value={values.date}
            onChange={(event) => update("date", event.target.value)}
            required
            aria-invalid={Boolean(fieldErrors.date)}
            aria-describedby={describedBy(ids.date, fieldErrors.date)}
          />
        </Field>
        <Field label="Area" htmlFor={ids.category} error={fieldErrors.category}>
          <Select
            id={ids.category}
            value={values.category}
            onChange={(event) => update("category", event.target.value as ProgressCategory)}
          >
            {PROGRESS_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {CATEGORY_LABELS[category]}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Skills" htmlFor={ids.skills} error={skillsError} hint={skillsHint}>
        <Input
          id={ids.skills}
          value={values.skills}
          onChange={(event) => update("skills", event.target.value)}
          autoCapitalize="none"
          aria-invalid={Boolean(skillsError)}
          aria-describedby={describedBy(ids.skills, skillsError, skillsHint)}
        />
      </Field>
      <Toggle
        id={ids.milestone}
        label="Mark as milestone"
        checked={values.isMilestone}
        onChange={(event) => update("isMilestone", event.target.checked)}
      />
      <Field label="Notes" htmlFor={ids.notes} error={fieldErrors.notes}>
        <Textarea
          id={ids.notes}
          value={values.notes}
          onChange={(event) => update("notes", event.target.value)}
          placeholder="What you did, what you learnt, and how it went"
          rows={4}
        />
      </Field>

      {formError ? (
        <p role="alert" className="text-footnote text-accent-text">
          {formError}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        {onDelete ? (
          <Button variant="destructive" onClick={onDelete} disabled={isPending}>
            Delete
          </Button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button variant="gray" onClick={onDone} disabled={isPending}>
            Cancel
          </Button>
          <Button type="submit" variant="filled" disabled={isPending}>
            {isPending ? "Saving" : isEditing ? "Save changes" : "Add entry"}
          </Button>
        </div>
      </div>
    </form>
  );
}
