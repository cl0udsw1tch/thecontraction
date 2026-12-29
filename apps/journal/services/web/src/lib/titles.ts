import type { Flow } from "@thecontraction/paper-contracts";

export const UNTITLED = "Untitled";

/** For where formulas can't be drawn, such as a browser tab. */
export const plainText = (content: Flow[]) =>
  content
    .map((part) => (part.type === "text" ? part.text : part.type === "reference" ? "…" : part.tex))
    .join("")
    .trim();
export const plainTitle = (title: Flow[]) => plainText(title) || UNTITLED;
