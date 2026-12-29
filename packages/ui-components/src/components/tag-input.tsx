"use client";

import { useState } from "react";
import { cn } from "../lib/cn";

type TagInputProps = {
  tags: readonly string[];
  /** Tags are trimmed and never repeat. */
  onChange: (tags: string[]) => void;
  "aria-label": string;
  placeholder?: string;
  maxLength?: number;
  className?: string;
};

/** A list of short texts. Enter, a comma or leaving the field adds what was typed; Backspace in an empty field removes the last one. */
export function TagInput({ tags, onChange, placeholder = "Add a tag", maxLength = 100, className, ...props }: TagInputProps) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const tag = draft.trim();
    setDraft("");
    if (tag !== "" && !tags.includes(tag)) onChange([...tags, tag]);
  };

  return (
    <div
      className={cn(
        "flex min-h-9 w-full flex-wrap items-center gap-1 rounded-md border border-border bg-surface p-1 transition-colors focus-within:border-accent/70 hover:border-border-strong",
        className,
      )}
    >
      {tags.map((tag) => (
        <span key={tag} className="inline-flex h-6.5 max-w-full items-center rounded-full bg-surface-3 pl-2.5 text-xs text-fg">
          <span className="truncate">{tag}</span>
          <button
            type="button"
            aria-label={`Remove ${tag}`}
            onClick={() => onChange(tags.filter((other) => other !== tag))}
            className="size-6.5 shrink-0 cursor-pointer rounded-full text-fg-muted hover:text-fg"
          >
            ×
          </button>
        </span>
      ))}
      <input
        aria-label={props["aria-label"]}
        value={draft}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={add}
        onKeyDown={(event) => {
          if (event.nativeEvent.isComposing) return;
          if ((event.key === "Enter" && !event.ctrlKey && !event.metaKey) || event.key === ",") {
            event.preventDefault();
            add();
          } else if (event.key === "Backspace" && draft === "" && tags.length > 0) {
            event.preventDefault();
            onChange(tags.slice(0, -1));
          }
        }}
        className="h-6.5 min-w-24 flex-1 bg-transparent px-1.5 text-sm text-fg outline-none placeholder:text-fg-subtle"
      />
    </div>
  );
}
