import type { Paper } from "@thecontraction/tex-editor-contracts";
import { labelPaper, numberPaper } from "@thecontraction/tex-editor-contracts";

/** Turns a figure's file name into a URL, or undefined when there is no such file. */
export type ImageUrl = (file: string) => string | undefined;

/** What rendering any node needs to know about the whole paper. Passed as a prop: React context doesn't work in server components. */
export interface PaperInfo {
  numbers: Map<string, string>;
  labels: Map<string, string>;
  imageUrl: ImageUrl;
}

export function paperInfo(paper: Paper, imageUrl: ImageUrl): PaperInfo {
  return { numbers: numberPaper(paper), labels: labelPaper(paper), imageUrl };
}
