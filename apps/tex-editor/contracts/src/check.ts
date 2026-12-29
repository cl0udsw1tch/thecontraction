import { numberPaper } from "./numbering.js";
import type { Paper } from "./paper.js";
import type { Flow } from "./text.js";
import { walkPaper, type PaperNode } from "./tree.js";

/** Something the author should fix. It doesn't make the paper invalid, so it never stops a save. */
export type PaperProblem =
  /** The target was deleted. */
  | { type: "brokenReference"; nodeId: string; targetId: string }
  /** The target exists but has no number to show, such as a proof or an unnumbered section. */
  | { type: "unnumberedReference"; nodeId: string; targetId: string }
  | { type: "missingImage"; nodeId: string };

/** The problems in a valid paper, in reading order. `nodeId` is the node to show; for the paper's title it is the paper's id. */
export function checkPaper(paper: Paper): PaperProblem[] {
  const nodes = [...walkPaper(paper)];
  const ids = new Set([paper.id, ...nodes.map((found) => found.node.id)]);
  const numbers = numberPaper(paper);
  const problems: PaperProblem[] = [];

  const checkText = (nodeId: string, text: Flow[]) => {
    for (const part of text) {
      if (part.type !== "reference" || numbers.has(part.targetId)) continue;
      const type = ids.has(part.targetId) ? "unnumberedReference" : "brokenReference";
      problems.push({ type, nodeId, targetId: part.targetId });
    }
  };

  checkText(paper.id, paper.title);
  for (const found of nodes) {
    checkText(found.node.id, textOf(found));
    if (found.node.type === "figure" && found.node.file === null) problems.push({ type: "missingImage", nodeId: found.node.id });
  }
  return problems;
}

/** All text directly in a node, not in the blocks inside it. */
function textOf({ node }: PaperNode): Flow[] {
  switch (node.type) {
    case "section":
      return node.title;
    case "paragraph":
      return node.content;
    case "list":
      return node.items.flat();
    case "figure":
      return node.caption;
    case "table":
      return [...node.caption, ...node.rows.flat(2)];
    case "equation":
    case "rawTex":
      return [];
    default:
      return node.name;
  }
}
