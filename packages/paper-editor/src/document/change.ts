import type { Paper } from "@thecontraction/tex-editor-contracts";

/** Where the caret goes. `field` is "main", or "row,column" in a table. */
export interface FocusTarget {
  id: string;
  field: string;
  caret: number | "start" | "end";
}

/** What an operation gives back: a valid paper and what to show, the reason it can't be done, or null when there is nothing to do. */
export type Change = {
  paper: Paper;
  /** The box to open. */
  open?: string;
  focus?: FocusTarget;
  /** Shown with an Undo button. */
  notice?: string;
} | { refused: string } | null;

export const caretIn = (id: string, caret: FocusTarget["caret"] = "end"): FocusTarget => ({ id, field: "main", caret });
