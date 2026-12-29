import type { Flow, Inline } from "@thecontraction/tex-editor-contracts";

type TextPart = Extract<Flow, { type: "text" }>;

/** Joins neighbouring text with the same formatting and drops empty text, which the format doesn't allow. */
export function tidyText<Part extends Flow>(parts: Part[]): Part[] {
  const result: Part[] = [];
  for (const part of parts) {
    const last = result.at(-1);
    if (part.type !== "text") result.push(part);
    else if (part.text === "") continue;
    else if (last?.type === "text" && last.bold === part.bold && last.italic === part.italic) result[result.length - 1] = { ...last, text: last.text + part.text };
    else result.push(part);
  }
  return result;
}

export const plainText = (text: string): TextPart => ({ type: "text", text: text.replace(/[\r\n]+/g, " ") });

/** For places that can't hold display maths: it becomes inline maths. */
export const withoutDisplayMaths = (flow: Flow[]): Inline[] => flow.map((part) => (part.type === "displayMath" ? { type: "inlineMath", tex: part.tex } : part));

/** Counted as the caret moves: each character, and each maths or reference box, is one step. */
export const lengthOf = (flow: Flow[]) => flow.reduce((sum, part) => sum + (part.type === "text" ? part.text.length : 1), 0);

export const isBlank = (flow: Flow[]) => flow.every((part) => part.type === "text" && part.text.trim() === "");

export function trimEnd(flow: Flow[]): Flow[] {
  const last = flow.at(-1);
  return last?.type === "text" ? tidyText([...flow.slice(0, -1), { ...last, text: last.text.trimEnd() }]) : flow;
}

export function trimStart(flow: Flow[]): Flow[] {
  const first = flow[0];
  return first?.type === "text" ? tidyText([{ ...first, text: first.text.trimStart() }, ...flow.slice(1)]) : flow;
}

/** As one formula, for an equation box. */
export const toFormula = (flow: Flow[]) =>
  flow
    .map((part) => (part.type === "text" ? (part.text.trim() === "" ? " " : `\\text{${escapeTex(part.text)}}`) : part.type === "reference" ? "" : part.tex))
    .join("")
    .trim();

const escapeTex = (text: string) =>
  text.replace(/[\\{}%&#_$~^]/g, (character) => ({ "\\": "\\textbackslash{}", "~": "\\textasciitilde{}", "^": "\\textasciicircum{}" })[character] ?? `\\${character}`);

/** As TeX source, for a raw TeX box and for pasting into other programs. */
export function toTexSource(flow: Flow[]): string {
  return flow
    .map((part) => {
      switch (part.type) {
        case "inlineMath":
          return `$${part.tex}$`;
        case "displayMath":
          return `\\[${part.tex}\\]`;
        case "reference":
          return `\\ref{${part.targetId}}`;
        case "text": {
          const italic = part.italic ? `\\emph{${escapeTex(part.text)}}` : escapeTex(part.text);
          return part.bold ? `\\textbf{${italic}}` : italic;
        }
      }
    })
    .join("");
}

const TOKEN = new RegExp(
  [
    /\$\$([\s\S]+?)\$\$/, // 1: display
    /\\\[([\s\S]+?)\\\]/, // 2: display
    /\\\(([\s\S]+?)\\\)/, // 3: inline
    /(?<!\\)\$(?!\s)((?:[^$\\]|\\[\s\S])+?)(?<!\s)\$(?!\d)/, // 4: inline. "$5 and $10" is money, not maths
    /\\(textbf|emph|textit)\{([^{}]*)\}/, // 5, 6: formatting
    /\\([%&#_$])/, // 7: an escaped character
  ]
    .map((pattern) => pattern.source)
    .join("|"),
  "g",
);

/** Reads one paragraph of pasted or raw text. Maths, bold, italic and escapes are recognised; all else stays as it is. */
export function parseTexText(source: string, marks: Pick<TextPart, "bold" | "italic"> = {}): Flow[] {
  const parts: Flow[] = [];
  let end = 0;
  const addText = (text: string) => parts.push({ ...plainText(text), ...marks });
  for (const match of source.matchAll(TOKEN)) {
    addText(source.slice(end, match.index));
    end = match.index + match[0].length;
    const display = match[1] ?? match[2];
    const inline = match[3] ?? match[4];
    if (display !== undefined) parts.push({ type: "displayMath", tex: display.trim() });
    else if (inline !== undefined) parts.push({ type: "inlineMath", tex: inline.trim() });
    else if (match[5] !== undefined) parts.push(...parseTexText(match[6] ?? "", { ...marks, ...(match[5] === "textbf" ? { bold: true } : { italic: true }) }));
    else addText(match[7] ?? "");
  }
  addText(source.slice(end));
  return tidyText(parts);
}

/** Pasted text, split where a line is empty. */
export const parseParagraphs = (source: string): Flow[][] =>
  source
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\s*\n\s*/g, " "))
    .filter((paragraph, _, all) => all.length === 1 || paragraph.trim() !== "")
    .map((paragraph) => parseTexText(paragraph));

/** Without formatting, for menus and messages. `labels` gives what references read as. */
export const toPlainText = (flow: Flow[], labels: ReadonlyMap<string, string>) =>
  flow
    .map((part) => (part.type === "text" ? part.text : part.type === "reference" ? (labels.get(part.targetId) ?? "??") : part.tex.replace(/\\([a-zA-Z]+)/g, "$1").replace(/[{}]/g, "")))
    .join("")
    .trim();
