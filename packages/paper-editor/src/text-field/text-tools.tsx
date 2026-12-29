import { Button } from "@thecontraction/ui-components/button";
import { Select } from "@thecontraction/ui-components/select";
import { useMemo, useRef, useState, type ReactNode } from "react";
import { toPlainText } from "../document/text";
import { useEditor } from "../state/editor-context";
import { FieldsContext, type FieldHandle, type Fields } from "./fields-context";

export interface TextToolsProps {
  /** The text fields the buttons work on: the one used last, or else the first. */
  children: ReactNode;
  bold?: boolean;
  displayMaths?: boolean;
  references?: boolean;
  /** More buttons after these. */
  extra?: ReactNode;
}

/** Text fields with the buttons for formatting, maths and references under them. */
export function TextTools({ children, bold = false, displayMaths = false, references = false, extra }: TextToolsProps) {
  const all = useRef<FieldHandle[]>([]);
  const active = useRef<FieldHandle | null>(null);
  const [marks, setMarks] = useState({ bold: false, italic: false });
  const fields = useMemo<Fields>(
    () => ({
      register: (field) => {
        all.current.push(field);
        return () => {
          all.current = all.current.filter((other) => other !== field);
          if (active.current === field) active.current = null;
        };
      },
      setActive: (field) => {
        active.current = field;
        const now = field.marks();
        setMarks((before) => (before.bold === now.bold && before.italic === now.italic ? before : now));
      },
    }),
    [],
  );
  const use = (action: (field: FieldHandle) => void) => () => {
    const field = active.current ?? all.current[0];
    if (field) action(field);
  };

  return (
    <FieldsContext value={fields}>
      {children}
      {/* Pressing a button must not take the caret out of the text */}
      <div className="pe-tools" onMouseDown={(event) => !(event.target instanceof HTMLSelectElement) && event.preventDefault()}>
        {bold && (
          <Button variant="secondary" size="sm" aria-pressed={marks.bold} onClick={use((field) => field.toggle("bold"))}>
            <b>Bold</b>
          </Button>
        )}
        <Button variant="secondary" size="sm" aria-pressed={marks.italic} onClick={use((field) => field.toggle("italic"))}>
          <i>Italic</i>
        </Button>
        <Button variant="secondary" size="sm" onClick={use((field) => field.insertMaths(false))}>
          + Inline maths
        </Button>
        {displayMaths && (
          <Button variant="secondary" size="sm" onClick={use((field) => field.insertMaths(true))}>
            + Display maths
          </Button>
        )}
        {references && <ReferenceMenu onPick={(id) => use((field) => field.insertReference(id))()} />}
        {extra}
      </div>
    </FieldsContext>
  );
}

/** Everything in the paper that has a number. */
function ReferenceMenu({ onPick }: { onPick: (id: string) => void }) {
  const { rows, labels } = useEditor();
  return (
    <Select aria-label="Insert reference" className="w-36" value="" onChange={(event) => onPick(event.target.value)}>
      <option value="">Refer to…</option>
      {rows.map(({ node }) => {
        const label = labels.get(node.id);
        if (label === undefined) return null;
        const text = "title" in node ? node.title : "name" in node ? node.name : "caption" in node ? node.caption : [];
        const description = toPlainText(text, labels).slice(0, 40);
        return (
          <option key={node.id} value={node.id}>
            {node.type === "equation" ? `Equation ${label}` : label}
            {description && `: ${description}`}
          </option>
        );
      })}
    </Select>
  );
}
