"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { createProject, updateProject } from "@/actions/project.actions";
import { STATUS_LABELS } from "@/lib/format";
import type { FieldErrors } from "@/lib/result";
import { PROJECT_STATUS_SCHEMA, type ProjectStatus } from "@/lib/validators";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea, describedBy } from "@/components/ui/Field";

export type ProjectFormValues = {
  id?: string;
  slug?: string;
  title: string;
  summary: string;
  buildLogMd: string;
  status: ProjectStatus;
  repoUrl: string;
  liveUrl: string;
};

export const EMPTY_PROJECT: ProjectFormValues = {
  title: "",
  summary: "",
  buildLogMd: "",
  status: "idea",
  repoUrl: "",
  liveUrl: "",
};

type ProjectFormProps = { initialValues: ProjectFormValues; onDone: () => void };

export function ProjectForm({ initialValues, onDone }: ProjectFormProps): React.ReactElement {
  const router = useRouter();
  const formId = useId();
  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const isEditing = Boolean(values.id);

  function update<K extends keyof ProjectFormValues>(key: K, value: ProjectFormValues[K]): void {
    setValues((current) => ({ ...current, [key]: value }));
  }

  function submit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    startTransition(async () => {
      const result = isEditing ? await updateProject(values) : await createProject(values);
      if (!result.ok) {
        setFormError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      onDone();
      // A renamed project gets a new slug, so follow it; an unchanged slug just re-renders in place.
      if (result.data.slug !== initialValues.slug) router.push(`/projects/${result.data.slug}`);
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
          placeholder="Reflow oven controller"
          aria-invalid={Boolean(fieldErrors.title)}
          aria-describedby={describedBy(id("title"), fieldErrors.title)}
        />
      </Field>
      <Field label="Status" htmlFor={id("status")}>
        <Select
          id={id("status")}
          value={values.status}
          onChange={(event) => update("status", event.target.value as ProjectStatus)}
        >
          {PROJECT_STATUS_SCHEMA.options.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Summary" htmlFor={id("summary")} error={fieldErrors.summary}>
        <Textarea
          id={id("summary")}
          rows={2}
          value={values.summary}
          onChange={(event) => update("summary", event.target.value)}
          className="min-h-16"
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Repository link" htmlFor={id("repo")} error={fieldErrors.repoUrl}>
          <Input
            id={id("repo")}
            type="url"
            inputMode="url"
            value={values.repoUrl}
            onChange={(event) => update("repoUrl", event.target.value)}
            placeholder="https://"
            aria-invalid={Boolean(fieldErrors.repoUrl)}
            aria-describedby={describedBy(id("repo"), fieldErrors.repoUrl)}
          />
        </Field>
        <Field label="Live link" htmlFor={id("live")} error={fieldErrors.liveUrl}>
          <Input
            id={id("live")}
            type="url"
            inputMode="url"
            value={values.liveUrl}
            onChange={(event) => update("liveUrl", event.target.value)}
            placeholder="https://"
            aria-invalid={Boolean(fieldErrors.liveUrl)}
            aria-describedby={describedBy(id("live"), fieldErrors.liveUrl)}
          />
        </Field>
      </div>
      <Field label="Build log" htmlFor={id("log")} hint="Markdown" error={fieldErrors.buildLogMd}>
        <Textarea
          id={id("log")}
          rows={6}
          value={values.buildLogMd}
          onChange={(event) => update("buildLogMd", event.target.value)}
          className="font-mono"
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
          {isPending ? "Saving" : isEditing ? "Save changes" : "Create project"}
        </Button>
      </div>
    </form>
  );
}
