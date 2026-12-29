import type { Inline } from "@thecontraction/paper-contracts";

export const UNTITLED = "Untitled";

/** For where formulas can't be drawn, such as a browser tab. */
export const plainTitle = (title: Inline[]) =>
  title
    .map((part) => (part.type === "text" ? part.text : part.type === "inlineMath" ? part.tex : "…"))
    .join("")
    .trim() || UNTITLED;
