import { foldText } from "@thecontraction/journal-contracts";
import { labelPaper, walkPaper, type Flow, type Paper } from "@thecontraction/paper-contracts";

/** For where formulas can't be drawn. */
export const plainTitle = (title: Flow[]) =>
  title
    .map((part) => (part.type === "text" ? part.text : part.type === "reference" ? "" : part.tex))
    .join("")
    .trim();

const plain = (flow: Flow[]) => flow.map((part) => (part.type === "text" ? part.text : " ")).join("");

/** The words an article is found by, folded. Formulas can't be searched. */
export function searchableText(paper: Paper): string {
  const parts = [plain(paper.title), ...paper.authors, ...paper.tags];
  for (const { node } of walkPaper(paper)) {
    if ("title" in node) parts.push(plain(node.title));
    if ("name" in node) parts.push(plain(node.name));
    if ("content" in node) parts.push(plain(node.content));
    if ("items" in node) parts.push(...node.items.map(plain));
    if ("rows" in node) parts.push(...node.rows.flat().map(plain));
    if ("caption" in node) parts.push(plain(node.caption));
  }
  return foldText(parts.join(" ").replaceAll("\0", "").replace(/\s+/g, " ").trim());
}

/** The images its figures show, each once, in order. */
export function figureFiles(paper: Paper): string[] {
  const files = new Set<string>();
  for (const { node } of walkPaper(paper)) if (node.type === "figure" && node.file !== null) files.add(node.file);
  return [...files];
}

const EXCERPT_LENGTH = 420;

/** How an article begins, in one paragraph with its inline formulas. A reference reads as its text: there is nothing here to link to. */
export function excerptOf(paper: Paper): Flow[] {
  const labels = labelPaper(paper);
  const excerpt: Flow[] = [];
  let length = 0;
  for (const { node } of walkPaper(paper)) {
    if (node.type !== "paragraph") continue;
    if (excerpt.length > 0) excerpt.push({ type: "text", text: " " });
    for (const part of node.content) {
      const shown: Flow = part.type === "displayMath" ? { type: "text", text: " … " } : part.type === "reference" ? { type: "text", text: labels.get(part.targetId) ?? "??" } : part;
      if (shown.type !== "text") {
        excerpt.push(shown);
        length += 10;
        continue;
      }
      const room = EXCERPT_LENGTH - length;
      if (shown.text.length > room) {
        const cut = shown.text.slice(0, Math.max(0, room));
        excerpt.push({ ...shown, text: `${cut.slice(0, cut.lastIndexOf(" ") + 1).trimEnd()}…` });
        return excerpt;
      }
      excerpt.push(shown);
      length += shown.text.length;
    }
  }
  return excerpt;
}
