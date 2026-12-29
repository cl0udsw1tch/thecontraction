import type { Flow, Paper } from "@thecontraction/tex-editor-contracts";
import { createNode } from "./box-types";
import { caretIn, type Change } from "./change";
import { BLOCK_LEVEL, INSIDE_LEVEL, fromRows, indexOfNode, isStatement, toRows } from "./rows";
import { isBlank, lengthOf, tidyText, trimEnd, trimStart } from "./text";

/**
 * Splits a paragraph box: the first part stays, each other part becomes its own box after it.
 * `after` is the text that was behind the caret; it ends up behind the last part, with the caret in between.
 */
export function splitParagraph(paper: Paper, id: string, parts: Flow[][], after: Flow[]): Change {
  const rows = toRows(paper);
  const index = indexOfNode(rows, id);
  const row = rows[index];
  if (row?.node.type !== "paragraph" || parts.length === 0) return null;

  // Enter in an empty last paragraph leaves the statement
  const isLastInside = row.level === INSIDE_LEVEL && rows[index - 1]?.level === INSIDE_LEVEL && rows[index + 1]?.level !== INSIDE_LEVEL;
  if (isLastInside && isBlank([...parts.flat(), ...after])) {
    rows[index] = { level: BLOCK_LEVEL, node: { ...row.node, content: [] } };
    const left = fromRows(paper, rows);
    return left && { paper: left, open: id, focus: caretIn(id) };
  }

  const last = parts.at(-1)!;
  const contents = [...parts.slice(0, -1).map((part) => trimEnd(tidyText(part))), tidyText([...last, ...(parts.length > 1 ? trimStart(after) : after)])];
  const added = contents.map((content, i) => ({
    level: row.level,
    node: i === 0 && row.node.type === "paragraph" ? { ...row.node, content } : { ...createNode("paragraph"), content } as typeof row.node,
  }));
  rows.splice(index, 1, ...added);
  const result = fromRows(paper, rows);
  const target = added.at(-1)!.node.id;
  return result && { paper: result, open: target, focus: caretIn(target, lengthOf(last)) };
}

/** Backspace at the start of a paragraph: joins it to the paragraph above. An empty one is deleted whatever is above. */
export function joinParagraph(paper: Paper, id: string): Change {
  const rows = toRows(paper);
  const index = indexOfNode(rows, id);
  const row = rows[index];
  const above = rows[index - 1];
  if (row?.node.type !== "paragraph" || !above) return null;
  const target = above.node.id;
  rows.splice(index, 1);
  if (above.node.type === "paragraph" && above.level === row.level) {
    const start = above.node.content;
    rows[index - 1] = { ...above, node: { ...above.node, content: tidyText([...start, ...row.node.content]) } };
    const joined = fromRows(paper, rows);
    return joined && { paper: joined, open: target, focus: caretIn(target, lengthOf(start)) };
  }
  if (!isBlank(row.node.content) || isStatement(above.node)) return null;
  const result = fromRows(paper, rows);
  return result && { paper: result, open: target, focus: caretIn(target) };
}
