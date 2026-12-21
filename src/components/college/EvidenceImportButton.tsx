"use client";

import { FileUp } from "lucide-react";
import { useId, useMemo, useRef, useState, useTransition } from "react";
import { importEvidence, type EvidenceImportSummary } from "@/actions/evidence.actions";
import {
  EVIDENCE_FIELD_LABELS,
  EVIDENCE_IMPORT_FIELDS,
  REQUIRED_IMPORT_FIELDS,
  buildEvidenceRows,
  guessColumnMapping,
  parseCsv,
  type ColumnMapping,
  type CsvTable,
  type EvidenceImportField,
} from "@/lib/evidence-import";
import { formatDate, formatMinutes, pluralise } from "@/lib/format";
import { EVIDENCE_IMPORT_BATCH_SIZE } from "@/lib/validators";
import { Button } from "@/components/ui/Button";
import { Field, Select } from "@/components/ui/Field";
import { ICON_PROPS } from "@/components/ui/icon";
import { Modal } from "@/components/ui/Modal";

const MAX_CSV_BYTES = 5 * 1024 * 1024;
const PREVIEW_ROWS = 3;
const SHOWN_PROBLEMS = 5;

type Loaded = { fileName: string; table: CsvTable; mapping: ColumnMapping };

export function EvidenceImportButton(): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button
        variant="tinted"
        icon={<FileUp {...ICON_PROPS} size={16} aria-hidden />}
        onClick={() => setIsOpen(true)}
      >
        Import
      </Button>
      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Import from OneFile"
        description="Bring in evidence from a OneFile export. Entries already imported are updated, not duplicated."
        size="wide"
      >
        {isOpen ? <EvidenceImporter onDone={() => setIsOpen(false)} /> : null}
      </Modal>
    </>
  );
}

function EvidenceImporter({ onDone }: { onDone: () => void }): React.ReactElement {
  const formId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [summary, setSummary] = useState<EvidenceImportSummary | null>(null);
  const [isPending, startTransition] = useTransition();

  const built = useMemo(
    () => (loaded ? buildEvidenceRows(loaded.table, loaded.mapping) : null),
    [loaded],
  );
  const missing = loaded
    ? REQUIRED_IMPORT_FIELDS.filter((field) => loaded.mapping[field] === undefined)
    : [];

  async function readFile(file: File | undefined): Promise<void> {
    setError(null);
    if (!file) return;
    if (file.size > MAX_CSV_BYTES) {
      setError("That file is over 5 MB. Export fewer entries at a time.");
      return;
    }
    if (!/\.(csv|tsv|txt)$/i.test(file.name)) {
      setError("Choose a CSV file. In Excel, use Save As and pick CSV UTF-8.");
      return;
    }
    const table = parseCsv(await file.text());
    if (table.headers.length === 0 || table.rows.length === 0) {
      setError("That file has no rows under its header. Check the export and try again.");
      return;
    }
    setLoaded({ fileName: file.name, table, mapping: guessColumnMapping(table.headers) });
  }

  function setColumn(field: EvidenceImportField, value: string): void {
    setLoaded((current) => {
      if (!current) return current;
      const mapping = { ...current.mapping };
      if (value === "") delete mapping[field];
      else mapping[field] = Number(value);
      return { ...current, mapping };
    });
  }

  function runImport(): void {
    const rows = built?.rows ?? [];
    if (rows.length === 0) return;
    setError(null);
    startTransition(async () => {
      const total: EvidenceImportSummary = { created: 0, updated: 0, skipped: 0 };
      setProgress({ done: 0, total: rows.length });
      for (let start = 0; start < rows.length; start += EVIDENCE_IMPORT_BATCH_SIZE) {
        const batch = rows.slice(start, start + EVIDENCE_IMPORT_BATCH_SIZE);
        const result = await importEvidence({ rows: batch });
        if (!result.ok) {
          setError(
            `${result.error} ${pluralise(start, "entry", "entries")} were imported before this.`,
          );
          setProgress(null);
          return;
        }
        total.created += result.data.created;
        total.updated += result.data.updated;
        total.skipped += result.data.skipped;
        setProgress({ done: start + batch.length, total: rows.length });
      }
      setProgress(null);
      setSummary(total);
    });
  }

  if (summary) {
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="text-body text-label">
          {pluralise(summary.created, "entry", "entries")} added,{" "}
          {pluralise(summary.updated, "entry", "entries")} updated
          {summary.skipped > 0 ? `, ${summary.skipped} already here` : ""}.
        </p>
        <p className="text-subheadline text-label-secondary">
          Open an entry to add photos or documents as evidence.
        </p>
        <div className="flex justify-end">
          <Button variant="filled" onClick={onDone}>
            Done
          </Button>
        </div>
      </div>
    );
  }

  if (!loaded || !built) {
    return (
      <div className="flex flex-col gap-4">
        <ol className="flex list-decimal flex-col gap-1 pl-5 text-subheadline text-label-secondary">
          <li>In OneFile, export your evidence or learning journal as a spreadsheet.</li>
          <li>If it downloads as an Excel file, open it and save a copy as CSV.</li>
          <li>Choose the CSV here. You can check the columns before anything is saved.</li>
        </ol>
        <div className="flex flex-col items-center gap-2 rounded-card bg-fill px-4 py-6 text-center">
          <FileUp
            size={28}
            strokeWidth={1.25}
            absoluteStrokeWidth
            className="text-label-secondary"
            aria-hidden
          />
          <Button variant="tinted" size="small" onClick={() => input.current?.click()}>
            Choose CSV file
          </Button>
          <input
            ref={input}
            type="file"
            accept=".csv,.tsv,.txt,text/csv"
            className="sr-only"
            aria-label="OneFile export"
            onChange={(event) => {
              void readFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </div>
        {error ? (
          <p role="alert" className="text-footnote text-accent-text">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  const columnOptions = loaded.table.headers.map((header, index) => ({
    value: String(index),
    label: header || `Column ${index + 1}`,
  }));
  const id = (name: string): string => `${formId}-${name}`;

  return (
    <div className="flex flex-col gap-5">
      <p className="text-subheadline text-label-secondary tabular-nums">
        <span className="text-label">{loaded.fileName}</span>,{" "}
        {pluralise(loaded.table.rows.length, "row")}.{" "}
        <button
          type="button"
          className="text-accent-text underline-offset-2 hover:underline"
          onClick={() => setLoaded(null)}
          disabled={isPending}
        >
          Choose another file
        </button>
      </p>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-2 text-headline text-label">Match the columns</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {EVIDENCE_IMPORT_FIELDS.map((field) => {
            const isRequired = REQUIRED_IMPORT_FIELDS.includes(field);
            return (
              <Field
                key={field}
                label={`${EVIDENCE_FIELD_LABELS[field]}${isRequired ? "" : " (optional)"}`}
                htmlFor={id(field)}
                error={
                  isRequired && loaded.mapping[field] === undefined
                    ? "Pick the column for this."
                    : undefined
                }
              >
                <Select
                  id={id(field)}
                  value={loaded.mapping[field] === undefined ? "" : String(loaded.mapping[field])}
                  onChange={(event) => setColumn(field, event.target.value)}
                  disabled={isPending}
                >
                  <option value="">Not in this file</option>
                  {columnOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </Field>
            );
          })}
        </div>
      </fieldset>

      {missing.length === 0 ? (
        <section aria-labelledby={id("preview")} className="flex flex-col gap-2">
          <h3 id={id("preview")} className="text-headline text-label">
            Preview
          </h3>
          {built.rows.length > 0 ? (
            <ul className="overflow-hidden rounded-card bg-elevated">
              {built.rows.slice(0, PREVIEW_ROWS).map((row, index) => (
                <li
                  key={`${row.externalRef ?? ""}-${index}`}
                  className="relative flex flex-col px-4 py-2 after:absolute after:right-0 after:bottom-0 after:left-4 after:h-px after:scale-y-50 after:bg-separator last:after:hidden"
                >
                  <span className="truncate text-subheadline text-label">{row.title}</span>
                  <span className="truncate text-caption text-label-secondary tabular-nums">
                    {[
                      formatDate(row.evidenceDate, "medium"),
                      row.externalRef,
                      row.offTheJobMinutes === null ? null : formatMinutes(row.offTheJobMinutes),
                      row.criteria.length > 0 ? row.criteria.join(", ") : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-subheadline text-label-secondary">
              No rows could be read with these columns.
            </p>
          )}
          {built.problems.length > 0 ? (
            <div className="text-footnote text-label-secondary">
              <p>
                {built.problems.length === 1 ? "1 row needs" : `${built.problems.length} rows need`}{" "}
                attention. Rows without a title or date are skipped.
              </p>
              <ul className="mt-1 flex flex-col gap-0.5 tabular-nums">
                {built.problems.slice(0, SHOWN_PROBLEMS).map((problem) => (
                  <li key={`${problem.line}-${problem.message}`}>
                    Line {problem.line}: {problem.message}
                  </li>
                ))}
                {built.problems.length > SHOWN_PROBLEMS ? (
                  <li>And {built.problems.length - SHOWN_PROBLEMS} more.</li>
                ) : null}
              </ul>
            </div>
          ) : null}
        </section>
      ) : null}

      {error ? (
        <p role="alert" className="text-footnote text-accent-text">
          {error}
        </p>
      ) : null}
      {progress ? (
        <p role="status" className="text-footnote text-label-secondary tabular-nums">
          Imported {progress.done} of {progress.total}
        </p>
      ) : null}

      <div className="flex justify-end gap-2">
        <Button variant="gray" onClick={onDone} disabled={isPending}>
          Cancel
        </Button>
        <Button
          variant="filled"
          onClick={runImport}
          disabled={isPending || missing.length > 0 || built.rows.length === 0}
        >
          {isPending ? "Importing" : `Import ${pluralise(built.rows.length, "entry", "entries")}`}
        </Button>
      </div>
    </div>
  );
}
