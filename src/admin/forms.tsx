import { useId, useState, type ReactNode } from "react";
import { LuX } from "react-icons/lu";
import { cn } from "../lib/cn";

/*
 * Small, accessible form controls for the editor: every input has a visible label,
 * help text is linked with aria-describedby, and problems show right under the field.
 */

interface FieldShellProps {
  id: string;
  label: string;
  help?: string;
  error?: string;
  children: ReactNode;
}

export function FieldShell({ id, label, help, error, children }: FieldShellProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-msg`} className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      ) : help ? (
        <p id={`${id}-msg`} className="mt-1.5 text-xs text-muted">
          {help}
        </p>
      ) : null}
    </div>
  );
}

function urlProblem(value: string): string | undefined {
  const v = value.trim();
  if (!v) return undefined;
  return /^https?:\/\/\S+$/i.test(v) ? undefined : "Links should start with https://";
}

export function TextField({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  help,
  required = false,
  autoFocus = false,
  list,
  showErrors = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "url" | "email" | "month" | "date" | "tel";
  placeholder?: string;
  help?: string;
  required?: boolean;
  autoFocus?: boolean;
  list?: string;
  /** Show "required" problems even before the field was visited (e.g. after pressing Add). */
  showErrors?: boolean;
}) {
  const id = useId();
  const [touched, setTouched] = useState(false);
  const error =
    type === "url"
      ? urlProblem(value)
      : required && (touched || showErrors) && !value.trim()
        ? `${label} is required`
        : undefined;
  return (
    <FieldShell id={id} label={label} help={help} error={error}>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        list={list}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => setTouched(true)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || help ? `${id}-msg` : undefined}
        data-autofocus={autoFocus ? "" : undefined}
        autoComplete="off"
        spellCheck={type === "text"}
        className="field"
      />
    </FieldShell>
  );
}

export function TextAreaField({
  label,
  value,
  onChange,
  rows = 4,
  placeholder,
  help,
  maxHint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  rows?: number;
  placeholder?: string;
  help?: string;
  /** Show a character counter with this soft limit. */
  maxHint?: number;
}) {
  const id = useId();
  const counter = maxHint ? `${value.length}/${maxHint} characters` : "";
  return (
    <FieldShell id={id} label={label} help={[help, counter].filter(Boolean).join(" · ") || undefined}>
      <textarea
        id={id}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={help || counter ? `${id}-msg` : undefined}
        className="field resize-y leading-relaxed"
      />
    </FieldShell>
  );
}

export function SelectField<T extends string>({
  label,
  value,
  options,
  onChange,
  labels,
  help,
}: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
  labels?: Record<string, string>;
  help?: string;
}) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} help={help}>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        aria-describedby={help ? `${id}-msg` : undefined}
        className="field appearance-auto"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {labels?.[o] ?? o}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

/** Free text with suggestions (e.g. skill categories already in use). */
export function ComboField({
  label,
  value,
  onChange,
  suggestions,
  placeholder,
  help,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  suggestions: string[];
  placeholder?: string;
  help?: string;
}) {
  const id = useId();
  const options = [...new Set(suggestions.map((s) => s.trim()).filter(Boolean))];
  // Typing a new name: true when the value isn't one of the existing options (or there are none).
  const [typing, setTyping] = useState(() => options.length === 0 || (value.trim() !== "" && !options.includes(value.trim())));
  const noun = label.toLowerCase();

  return (
    <FieldShell id={id} label={label} help={help}>
      {options.length > 0 && (
        <select
          id={id}
          value={typing ? NEW_OPTION : value.trim()}
          onChange={(e) => {
            if (e.target.value === NEW_OPTION) {
              setTyping(true);
              onChange("");
            } else {
              setTyping(false);
              onChange(e.target.value);
            }
          }}
          aria-describedby={help ? `${id}-msg` : undefined}
          className="field appearance-auto"
        >
          {!typing && !options.includes(value.trim()) && <option value={value.trim()}>Choose a {noun}…</option>}
          {options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
          <option value={NEW_OPTION}>+ New {noun}…</option>
        </select>
      )}
      {typing && (
        <input
          id={options.length > 0 ? `${id}-new` : id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          aria-label={options.length > 0 ? `New ${noun} name` : undefined}
          aria-describedby={help ? `${id}-msg` : undefined}
          autoFocus={options.length > 0}
          className={cn("field", options.length > 0 && "mt-2")}
        />
      )}
    </FieldShell>
  );
}

const NEW_OPTION = "__new__";

/** Tags: type and press Enter or comma. Backspace on an empty input removes the last tag. */
export function TagsField({
  label,
  value,
  onChange,
  placeholder,
  help,
}: {
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  help?: string;
}) {
  const id = useId();
  const [text, setText] = useState("");
  const add = (raw: string) => {
    const parts = raw
      .split(",")
      .map((p) => p.trim())
      .filter((p) => p && !value.includes(p));
    if (parts.length) onChange([...value, ...parts]);
    setText("");
  };
  return (
    <FieldShell id={id} label={label} help={help ?? "Press Enter or comma to add."}>
      <div className="field flex min-h-11 flex-wrap items-center gap-1.5 py-1.5 focus-within:border-ring">
        {value.map((tag) => (
          <span key={tag} className="chip gap-1 py-0.5 pr-1">
            {tag}
            <button
              type="button"
              onClick={() => onChange(value.filter((t) => t !== tag))}
              aria-label={`Remove ${tag}`}
              className="flex size-6 items-center justify-center rounded-full hover:bg-pill"
            >
              <LuX className="size-3.5" aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={text}
          placeholder={value.length ? "" : placeholder}
          onChange={(e) => {
            const v = e.target.value;
            if (v.includes(",")) add(v);
            else setText(v);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add(text);
            } else if (e.key === "Backspace" && !text && value.length) {
              onChange(value.slice(0, -1));
            }
          }}
          onBlur={() => text.trim() && add(text)}
          aria-describedby={`${id}-msg`}
          className="min-w-[8rem] flex-1 bg-transparent py-1 outline-none"
        />
      </div>
    </FieldShell>
  );
}

/** One entry per line (e.g. experience highlights). Empty lines are dropped when you leave the field. */
export function LinesField({
  label,
  value,
  onChange,
  help,
  placeholder,
}: {
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
  help?: string;
  placeholder?: string;
}) {
  const id = useId();
  return (
    <FieldShell id={id} label={label} help={help ?? "One per line."}>
      <textarea
        id={id}
        rows={5}
        value={value.join("\n")}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value.split("\n"))}
        onBlur={() => {
          const cleaned = value.map((l) => l.trim()).filter(Boolean);
          if (cleaned.length !== value.length || cleaned.some((l, i) => l !== value[i])) onChange(cleaned);
        }}
        aria-describedby={`${id}-msg`}
        className="field resize-y leading-relaxed"
      />
    </FieldShell>
  );
}

export function Switch({
  label,
  checked,
  onChange,
  help,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  help?: string;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <span id={`${id}-label`} className="block text-sm font-medium">
          {label}
        </span>
        {help && (
          <span id={`${id}-help`} className="mt-0.5 block text-xs text-muted">
            {help}
          </span>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={help ? `${id}-help` : undefined}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 inline-flex h-7 w-12 shrink-0 items-center rounded-full border border-line transition-colors duration-200",
          checked ? "bg-accent" : "bg-subtle",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "inline-block size-5 rounded-full bg-white shadow transition-transform duration-200 motion-reduce:transition-none",
            checked ? "translate-x-6" : "translate-x-1",
          )}
        />
      </button>
    </div>
  );
}

/** Segmented control (radio group) for choices like "Paste a link / Upload a file". */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-full border border-line bg-subtle p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "min-h-9 rounded-full px-3.5 text-sm font-medium transition-colors pointer-coarse:min-h-11",
            value === o.value ? "bg-gradient-accent text-white" : "text-muted hover:text-fg",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
