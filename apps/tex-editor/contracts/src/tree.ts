import type { Block, Paper, Section, Statement } from "./paper.js";

export type SectionLevel = "section" | "subsection" | "subsubsection";
const LEVELS: readonly SectionLevel[] = ["section", "subsection", "subsubsection"];

export type PaperNode =
  | { kind: "section"; node: Section; level: SectionLevel; parent: Paper | Section }
  | { kind: "block"; node: Block; parent: Paper | Section | Statement };

/** Everything in the paper in reading order, each node before what is inside it. The paper itself is not included. */
export function* walkPaper(paper: Paper): Generator<PaperNode> {
  yield* walkBlocks(paper);
  yield* walkSections(paper, 0);
}

function* walkBlocks(parent: Paper | Section | Statement): Generator<PaperNode> {
  for (const block of parent.blocks) {
    yield { kind: "block", node: block, parent };
    if ("blocks" in block) yield* walkBlocks(block);
  }
}

function* walkSections(parent: Paper | Section, depth: number): Generator<PaperNode> {
  for (const section of parent.sections) {
    const level = LEVELS[depth];
    if (level === undefined) throw new RangeError("Sections go at most three levels deep");
    yield { kind: "section", node: section, level, parent };
    yield* walkBlocks(section);
    yield* walkSections(section, depth + 1);
  }
}

export function findNode(paper: Paper, id: string): PaperNode | undefined {
  for (const found of walkPaper(paper)) if (found.node.id === id) return found;
  return undefined;
}
