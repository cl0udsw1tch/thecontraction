"use client";

import { Fragment, useState } from "react";
import { Field } from "@thecontraction/ui-components/field";
import { Input } from "@thecontraction/ui-components/input";
import { Select } from "@thecontraction/ui-components/select";
import { Switch } from "@thecontraction/ui-components/switch";
import { Textarea } from "@thecontraction/ui-components/textarea";
import { cn } from "@/lib/cn";
import { getAt, type JsonObject, type ParameterField, type ParameterSection } from "@/lib/parameters";

export type WidgetProps = {
  field: ParameterField;
  id: string;
  value: unknown;
  error?: string;
  onChange: (value: unknown) => void;
};

/**
 * Custom controls for particular parameters, keyed by dotted path; `null` hides the
 * parameter. These are render functions, not components, so they can close over the
 * caller's state without remounting (and losing their own state) on every render.
 */
export type Widgets = Record<string, ((props: WidgetProps) => React.ReactNode) | null>;

type ParametersFormProps = {
  sections: ParameterSection[];
  value: JsonObject;
  /** Validation messages keyed by dotted path. */
  errors: Record<string, string>;
  onChange: (path: string[], value: unknown) => void;
  widgets?: Widgets;
};

/** A form generated from a strategy's parameter schema, one collapsible group per section. */
export function ParametersForm({ sections, value, errors, onChange, widgets = {} }: ParametersFormProps) {
  return (
    <div className="flex flex-col divide-y divide-border">
      {sections.map((section) => {
        const fields = section.fields.filter((field) => widgets[field.path.join(".")] !== null);
        if (fields.length === 0) return null;
        const invalid = fields.some((field) => errors[field.path.join(".")]);
        return (
          <details key={section.key} open className="group py-3 first:pt-0 last:pb-0">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 py-1 text-xs font-medium tracking-wide text-fg-muted uppercase select-none hover:text-fg">
              <span className={cn(invalid && "text-negative")}>{section.title}</span>
              <svg
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden
                className="size-3.5 text-fg-subtle transition-transform group-open:rotate-180"
              >
                <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </summary>
            {section.description && <p className="mt-1 text-xs text-pretty text-fg-subtle">{section.description}</p>}
            <div className="mt-3 flex flex-col gap-3">
              {fields.map((field) => {
                const path = field.path.join(".");
                const props: WidgetProps = {
                  field,
                  id: `parameter-${field.path.join("-")}`,
                  value: getAt(value, field.path),
                  error: errors[path],
                  onChange: (next) => onChange(field.path, next),
                };
                const render = widgets[path];
                return <Fragment key={path}>{render ? render(props) : <DefaultField {...props} />}</Fragment>;
              })}
            </div>
          </details>
        );
      })}
    </div>
  );
}

function DefaultField(props: WidgetProps) {
  const { field, id, error } = props;
  if (field.kind === "boolean") {
    return (
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor={id} className="text-xs font-medium text-fg-muted">
            {field.label}
          </label>
          <Switch id={id} checked={props.value === true} onCheckedChange={props.onChange} />
        </div>
        {error && <p className="text-xs text-negative">{error}</p>}
      </div>
    );
  }
  return (
    <Field label={field.label} htmlFor={id} error={error}>
      <FieldControl {...props} />
    </Field>
  );
}

function FieldControl({ field, id, value, error, onChange }: WidgetProps) {
  const common = {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-message` : undefined,
  };

  switch (field.kind) {
    case "enum":
      return (
        <Select {...common} value={String(value ?? "")} onChange={(event) => onChange(event.target.value)}>
          {field.options?.map((option) => (
            <option key={option} value={option}>
              {humanizeOption(option)}
            </option>
          ))}
        </Select>
      );
    case "integer":
    case "number":
      return <NumberInput {...common} value={value} integer={field.kind === "integer"} onChange={onChange} />;
    case "date":
    case "time":
      return (
        <div className="flex items-center gap-1.5">
          <Input
            {...common}
            type={field.kind}
            value={typeof value === "string" ? value.slice(0, field.kind === "time" ? 5 : 10) : ""}
            onChange={(event) => onChange(event.target.value || null)}
            className="font-mono text-xs [color-scheme:dark]"
          />
          {field.nullable && value != null && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="cursor-pointer px-1 text-xs text-fg-subtle hover:text-fg"
              aria-label={`Clear ${field.label}`}
            >
              Clear
            </button>
          )}
        </div>
      );
    case "integer-list":
      return (
        <DraftInput
          {...common}
          value={value}
          format={(v) => (Array.isArray(v) ? v.join(", ") : "")}
          parse={(text) =>
            text
              .split(",")
              .map((part) => part.trim())
              .filter(Boolean)
              .map(Number)
          }
          onChange={onChange}
        />
      );
    case "json":
      return (
        <DraftInput
          {...common}
          multiline
          value={value}
          format={(v) => JSON.stringify(v ?? null, null, 2)}
          parse={(text) => {
            try {
              return JSON.parse(text);
            } catch {
              return text; // Left as a string so validation flags it.
            }
          }}
          onChange={onChange}
        />
      );
    default:
      return (
        <Input
          {...common}
          value={typeof value === "string" ? value : ""}
          onChange={(event) => onChange(field.nullable && event.target.value === "" ? null : event.target.value)}
        />
      );
  }
}

type NumberInputProps = Omit<React.ComponentProps<"input">, "value" | "onChange"> & {
  value: unknown;
  integer: boolean;
  onChange: (value: unknown) => void;
};

function NumberInput({ value, integer, onChange, ...props }: NumberInputProps) {
  return (
    <DraftInput
      {...props}
      type="number"
      step={integer ? 1 : "any"}
      inputMode={integer ? "numeric" : "decimal"}
      className="font-mono"
      value={value}
      format={(v) => (typeof v === "number" ? String(v) : "")}
      // An empty or partial number becomes null, which validation reports.
      parse={(text) => (text.trim() === "" || Number.isNaN(Number(text)) ? null : Number(text))}
      onChange={onChange}
    />
  );
}

type DraftInputProps = Omit<React.ComponentProps<"input">, "value" | "onChange"> & {
  value: unknown;
  format: (value: unknown) => string;
  parse: (text: string) => unknown;
  onChange: (value: unknown) => void;
  multiline?: boolean;
};

/**
 * Keeps the text as typed ("0.", "1, 2,") while committing the parsed value, so
 * reformatting the value can't fight the cursor mid-edit.
 */
function DraftInput({ value, format, parse, onChange, multiline = false, ...props }: DraftInputProps) {
  const [draft, setDraft] = useState(() => format(value));
  const [committed, setCommitted] = useState(value);
  if (!Object.is(committed, value)) {
    // Changed from outside (a reset, a chart selection): show the new value.
    setCommitted(value);
    setDraft(format(value));
  }

  const edit = (text: string) => {
    const next = parse(text);
    setDraft(text);
    setCommitted(next);
    onChange(next);
  };

  return multiline ? (
    <Textarea
      id={props.id}
      aria-invalid={props["aria-invalid"]}
      aria-describedby={props["aria-describedby"]}
      rows={4}
      value={draft}
      onChange={(event) => edit(event.target.value)}
      className="font-mono text-xs"
    />
  ) : (
    <Input {...props} value={draft} onChange={(event) => edit(event.target.value)} />
  );
}

function humanizeOption(option: string): string {
  const words = option.replaceAll("_", " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}
