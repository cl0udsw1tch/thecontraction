import { createContext } from "react";

/** What the buttons of a box can do to one of its text fields. */
export interface FieldHandle {
  marks: () => { bold: boolean; italic: boolean };
  toggle: (mark: "bold" | "italic") => void;
  insertMaths: (display: boolean) => void;
  insertReference: (targetId: string) => void;
}

/** Lets the text fields of a box tell its buttons which field was used last. */
export interface Fields {
  register: (field: FieldHandle) => () => void;
  setActive: (field: FieldHandle) => void;
}
export const FieldsContext = createContext<Fields | null>(null);
