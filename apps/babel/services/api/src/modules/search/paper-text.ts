import { foldText } from "@thecontraction/babel-contracts";
import { walkPaper, type Flow, type Paper } from "@thecontraction/paper-contracts";

/** Formulas and references can't be searched; "…" shows that something is there. */
const plain = (flow: Flow[]) => flow.map((part) => (part.type === "text" ? part.text : "…")).join("");
const tidy = (text: string) => text.replaceAll("\0", "").replace(/\s+/g, " ").trim().normalize("NFC");

/** What a paper is found by. Empty the PaperText table in a migration when this changes, so that every paper is read again. */
export function searchableText(paper: Paper): { text: string; search: string } {
  const parts: string[] = [];
  for (const { node } of walkPaper(paper)) {
    if ("title" in node) parts.push(plain(node.title));
    if ("name" in node) parts.push(plain(node.name));
    if ("content" in node) parts.push(plain(node.content));
    if ("items" in node) parts.push(...node.items.map(plain));
    if ("rows" in node) parts.push(...node.rows.flat().map(plain));
    if ("caption" in node) parts.push(plain(node.caption));
  }
  const text = tidy(parts.filter((part) => part.trim() !== "").join(" "));
  const details = [plain(paper.title), ...paper.authors, ...paper.tags].map(tidy);
  return { text, search: foldText([...details, text].join("\n")) };
}

const BEFORE = 60;
const AFTER = 110;

/** The text around the first of the words that is in it, cut between words, or null when none is. */
export function snippetOf(text: string, words: string[]): string | null {
  const folded = foldText(text);
  const at = Math.min(...words.map((word) => folded.indexOf(word)).filter((index) => index >= 0));
  if (at === Infinity) return null;
  let start = 0;
  if (at > BEFORE) {
    const space = text.indexOf(" ", at - BEFORE);
    start = space >= 0 && space < at ? space + 1 : at;
  }
  let end = text.length;
  if (at + AFTER < text.length) {
    const space = text.lastIndexOf(" ", at + AFTER);
    end = space > at ? space : at + AFTER;
  }
  return `${start > 0 ? "…" : ""}${text.slice(start, end)}${end < text.length ? "…" : ""}`;
}
