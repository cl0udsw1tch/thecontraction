import type { Block, ContentBlock, Flow, Paper, Section } from "@thecontraction/tex-editor-contracts";
import { BOX_NAMES, boxTypeOf, boxTypesAllowed, createNode, headingLevel, isStatementType, type BoxType } from "./box-types";
import type { Change } from "./change";
import { BLOCK_LEVEL, INSIDE_LEVEL, fromRows, indexOfNode, isStatement, toRows, type Row } from "./rows";
import { ONE_SECTION } from "./structure";
import { isBlank, parseTexText, plainText, tidyText, toFormula, toTexSource, withoutDisplayMaths } from "./text";

/** Changes what a box is. Its text comes along as far as the new type has a place for it. */
export function changeType(paper: Paper, id: string, type: BoxType): Change {
  const rows = toRows(paper);
  const index = indexOfNode(rows, id);
  const row = rows[index];
  if (!row || boxTypeOf(row) === type || !boxTypesAllowed(row, type)) return null;
  const { rows: replacement, following } = retyped(row, type, rows[index + 1]);
  const lost = whatIsLost(row, type);

  rows.splice(index, 1 + following, ...replacement);
  if (isStatement(row.node) && !isStatementType(type)) {
    // The statement is gone, so what was left inside it moves out
    for (let i = index + replacement.length; rows[i]?.level === INSIDE_LEVEL; i++) rows[i] = { ...rows[i]!, level: BLOCK_LEVEL };
  }
  const result = fromRows(paper, rows);
  if (!result) return { refused: rows.some((candidate) => candidate.level === 1) ? "Move or delete the headings under it first" : ONE_SECTION };
  return { paper: result, open: replacement[0]!.node.id, ...(lost && { notice: lost }) };
}

/** The rows that replace a box, and how many of the rows after it they use up. */
function retyped(row: Row, type: BoxType, next: Row | undefined): { rows: Row[]; following: number } {
  const { node } = row;
  const keep = { id: node.id, tags: node.tags };
  if (isStatementType(type)) {
    if (isStatement(node)) return { rows: [{ ...row, node: { ...node, type } }], following: 0 };
    const statement = createNode(type);
    if (node.type === "section" || node.type === "paragraph") {
      const paragraph = { ...createNode("paragraph"), content: textOf(node) } as Block;
      return { rows: [{ level: BLOCK_LEVEL, node: { ...statement, ...keep } }, { level: INSIDE_LEVEL, node: paragraph }], following: 0 };
    }
    return { rows: [{ level: BLOCK_LEVEL, node: statement }, { level: INSIDE_LEVEL, node }], following: 0 };
  }

  const level = headingLevel(type) ?? (row.level === INSIDE_LEVEL ? INSIDE_LEVEL : BLOCK_LEVEL);
  let text = textOf(node);
  let following = 0;
  if (isStatement(node) && !(headingLevel(type) !== null && !isBlank(node.name)) && next?.level === INSIDE_LEVEL && next.node.type === "paragraph") {
    text = next.node.content;
    following = 1;
  }
  if (node.type === "list" && type === "paragraph") {
    const [first = [], ...others] = node.items;
    const paragraph = (content: Flow[], base = {}) => ({ level, node: { ...createNode("paragraph"), ...base, content } as Block });
    return { rows: [paragraph(first, keep), ...others.map((item) => paragraph(item))], following };
  }
  return { rows: [{ level, node: { ...withText(createNode(type), text), ...keep } }], following };
}

/** The text a box can hand on to another type. */
function textOf(node: Section | Block): Flow[] {
  switch (node.type) {
    case "section":
      return node.title;
    case "paragraph":
      return node.content;
    case "list":
      return tidyText(node.items.flatMap((item, index) => (index === 0 ? item : [plainText(" "), ...item])));
    case "equation":
      return node.tex.trim() === "" ? [] : [{ type: "displayMath", tex: node.tex }];
    case "rawTex":
      return parseTexText(node.tex);
    case "figure":
    case "table":
      return node.caption;
    default:
      return node.name;
  }
}

function withText(node: Section | Block, text: Flow[]): Section | Block {
  switch (node.type) {
    case "section":
      return { ...node, title: withoutDisplayMaths(text) };
    case "paragraph":
      return { ...node, content: text };
    case "list":
      return { ...node, items: [text] };
    case "equation":
      return { ...node, tex: toFormula(text) };
    case "rawTex":
      return { ...node, tex: toTexSource(text) };
    case "figure":
    case "table":
      return { ...node, caption: withoutDisplayMaths(text) };
    default:
      return node;
  }
}

function whatIsLost({ node }: Row, type: BoxType): string | null {
  if (isStatementType(type)) return null;
  const content = node as ContentBlock;
  if (content.type === "figure" && content.file !== null) return `${BOX_NAMES.figure} removed, its caption kept`;
  if (content.type === "table" && !content.rows.flat().every(isBlank)) return "Table cells removed, the caption kept";
  return null;
}
