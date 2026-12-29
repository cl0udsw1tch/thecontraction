"use client";

import type { Flow } from "@thecontraction/paper-contracts";
import { listFormat } from "./text-field/schema";
import { TextField } from "./text-field/text-field";
import { TextTools } from "./text-field/text-tools";

export interface FormattedTextInputProps {
  /** Paragraphs. Show them with `FormattedText` of paper-reader. */
  value: Flow[][];
  onChange: (value: Flow[][]) => void;
  label: string;
  placeholder?: string;
}

/** The editor's text box by itself, for text that isn't in a paper: paragraphs with bold, italic and maths boxes. */
export function FormattedTextInput({ value, onChange, label, placeholder = "" }: FormattedTextInputProps) {
  return (
    <div className="pe-formatted-text">
      <TextTools bold displayMaths>
        <TextField nodeId="text" name="text" format={listFormat} value={value} onChange={onChange} label={label} placeholder={placeholder} />
      </TextTools>
    </div>
  );
}
