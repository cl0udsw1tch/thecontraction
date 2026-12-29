import { type Block, type ContentBlock, type Paper, type Section, type Statement } from "@thecontraction/tex-editor-contracts";

/**
 * The boxes of a paper as a list in reading order. Moving, adding and retyping are simple on a list, because where a box
 * belongs follows from what is above it; `fromRows` turns the list back into the tree. Only used inside an operation.
 */
export interface Row {
  /** 1 to 3 for headings. A box belongs to the nearest box above it with a lower level. */
  level: number;
  node: Section | Block;
}
export const BLOCK_LEVEL = 4;
/** A box inside a statement. */
export const INSIDE_LEVEL = 5;

export const isStatement = (node: Section | Block): node is Statement => node.type !== "section" && "blocks" in node;
export const isContent = (node: Section | Block): node is ContentBlock => node.type !== "section" && !isStatement(node);

export function toRows(paper: Paper): Row[] {
  const rows: Row[] = [];
  const addBlocks = (blocks: Block[]) => {
    for (const node of blocks) {
      rows.push({ level: BLOCK_LEVEL, node });
      if (isStatement(node)) for (const inner of node.blocks) rows.push({ level: INSIDE_LEVEL, node: inner });
    }
  };
  const addSections = (sections: Section[], level: number) => {
    for (const node of sections) {
      rows.push({ level, node });
      addBlocks(node.blocks);
      addSections(node.sections, level + 1);
    }
  };
  addBlocks(paper.blocks);
  addSections(paper.sections, 1);
  return rows;
}

/** Null when the rows don't make a paper: there is no section, or a heading skips a level. */
export function fromRows(paper: Paper, rows: Row[]): Paper | null {
  const result: Paper = { ...paper, blocks: [], sections: [] };
  const headings: Section[] = [];
  let statement: Statement | null = null;
  for (const { level, node } of rows) {
    if (node.type === "section") {
      if (level > headings.length + 1) return null;
      headings.length = level - 1;
      const section: Section = { ...node, blocks: [], sections: [] };
      (headings.at(-1) ?? result).sections.push(section);
      headings.push(section);
      statement = null;
      continue;
    }
    if (level === INSIDE_LEVEL && statement && isContent(node)) {
      statement.blocks.push(node);
      continue;
    }
    // A box marked as inside with no statement above it is an ordinary box
    const block: Block = isStatement(node) ? { ...node, blocks: [] } : node;
    (headings.at(-1) ?? result).blocks.push(block);
    statement = isStatement(block) ? block : null;
  }
  return result.sections.length > 0 ? result : null;
}

export const indexOfNode = (rows: Row[], id: string) => rows.findIndex((row) => row.node.id === id);

/** The index after everything that belongs to the box at `index`. */
export function groupEnd(rows: Row[], index: number): number {
  const level = rows[index]?.level ?? 0;
  let end = index + 1;
  while (end < rows.length && rows[end]!.level > level) end++;
  return end;
}

/** The boxes the box at `index` belongs to, nearest first. */
export function ancestors(rows: Row[], index: number): number[] {
  const found: number[] = [];
  let level = rows[index]?.level ?? 0;
  for (let i = index - 1; i >= 0 && level > 1; i--) {
    if (rows[i]!.level >= level || (rows[i]!.level === BLOCK_LEVEL && !isStatement(rows[i]!.node))) continue;
    found.push(i);
    level = rows[i]!.level;
  }
  return found;
}

/** Indexes of the top-level headings. */
export const sectionStarts = (rows: Row[]) => rows.flatMap((row, index) => (row.level === 1 ? [index] : []));

/** Which top-level section a box is shown with; what comes before the first section counts with it. */
export const sectionIndexAt = (rows: Row[], index: number) => Math.max(0, sectionStarts(rows).filter((start) => start <= index).length - 1);

/** The boxes shown together with a top-level section: from `start` up to `end`. */
export function sectionSpan(rows: Row[], sectionIndex: number): { heading: number; start: number; end: number } {
  const heading = sectionStarts(rows)[sectionIndex] ?? 0;
  return { heading, start: sectionIndex === 0 ? 0 : heading, end: groupEnd(rows, heading) };
}
