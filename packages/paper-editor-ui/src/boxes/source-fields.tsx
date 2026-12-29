import { Maths } from "@thecontraction/paper-reader";
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { useEditor } from "../state/editor-context";

interface SourceFieldProps {
  nodeId: string;
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
  onBlur?: () => void;
  onKeyDown?: (event: KeyboardEvent<HTMLTextAreaElement>) => void;
}

/** TeX typed as source. Grows with its text. */
export function SourceField({ nodeId, value, onChange, label, ...props }: SourceFieldProps) {
  const { focus } = useEditor().state;
  const element = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const field = element.current!;
    field.style.height = "auto";
    field.style.height = `${field.scrollHeight}px`;
  }, [value]);
  // Layout effects here and below: focus must arrive before the next key does
  useLayoutEffect(() => {
    if (focus?.id === nodeId) element.current?.focus({ preventScroll: true });
  }, [focus, nodeId]);
  return (
    <textarea ref={element} className="pe-source" rows={1} spellCheck={false} autoCapitalize="off" aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} {...props} />
  );
}

/** Shows the equation; clicking it opens its TeX. */
export function EquationField({ nodeId, tex, onChange }: { nodeId: string; tex: string; onChange: (tex: string) => void }) {
  const { focus } = useEditor().state;
  const [isEditing, setEditing] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (focus?.id === nodeId) setEditing(true);
  }, [focus, nodeId]);
  useLayoutEffect(() => {
    if (isEditing) field.current?.querySelector("textarea")?.focus({ preventScroll: true });
  }, [isEditing]);

  if (!isEditing) {
    return (
      <button ref={button} type="button" className="pe-equation-field" aria-label="Edit equation" onClick={() => setEditing(true)}>
        {tex.trim() === "" ? <span className="pe-placeholder">Write an equation</span> : <Maths tex={tex} display />}
      </button>
    );
  }
  return (
    <div ref={field} className="pe-equation-field">
      <SourceField
        nodeId={nodeId}
        label="Equation"
        placeholder="e = mc^2"
        value={tex}
        onChange={onChange}
        onBlur={() => setEditing(false)}
        onKeyDown={(event) => {
          const closes = event.key === "Escape" || (event.key === "Enter" && !event.shiftKey && !event.ctrlKey && !event.metaKey);
          if (!closes || event.nativeEvent.isComposing) return;
          event.preventDefault();
          event.stopPropagation();
          setEditing(false);
        }}
      />
    </div>
  );
}
