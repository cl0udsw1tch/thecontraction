import type { Block, Paper, Section } from "@thecontraction/tex-editor-contracts";
import { BOX_NAMES, boxTypeOf, createNode, headingLevel, isContentType, isStatementType, newId, type BoxType } from "./box-types";
import { caretIn, type Change } from "./change";
import { BLOCK_LEVEL, INSIDE_LEVEL, ancestors, fromRows, groupEnd, indexOfNode, isContent, isStatement, sectionIndexAt, sectionStarts, toRows, type Row } from "./rows";

/** Before the box at `index`, or at the end of the paper. `inside`: in the statement above rather than after it. */
export interface Place {
  index: number;
  inside: boolean;
}

export const ONE_SECTION = "A paper needs at least one section";
const NEEDS_PARENT = "A subsection needs a section above it, and a subsubsection a subsection";
export const boxCount = (count: number) => (count === 1 ? "1 box" : `${count} boxes`);

const refusal = (rows: Row[]) => ({ refused: rows.some((row) => row.level === 1) ? NEEDS_PARENT : ONE_SECTION });

/** The statement holding the box at `index`, or -1. */
const homeOf = (rows: Row[], index: number) => (rows[index]?.level === INSIDE_LEVEL ? (ancestors(rows, index)[0] ?? -1) : -1);

function rowsFor(type: BoxType, inside: boolean): Row[] {
  const node = createNode(type);
  const rows: Row[] = [{ level: headingLevel(type) ?? (inside ? INSIDE_LEVEL : BLOCK_LEVEL), node }];
  if (isStatementType(type)) rows.push({ level: INSIDE_LEVEL, node: createNode("paragraph") });
  return rows;
}

export function canAdd(rows: Row[], paper: Paper, type: BoxType, place: Place): boolean {
  if (place.inside) return isContentType(type);
  const level = headingLevel(type);
  return level === null || fromRows(paper, rows.toSpliced(place.index, 0, ...rowsFor(type, false))) !== null;
}

export function addBox(paper: Paper, type: BoxType, place: Place): Change {
  const rows = toRows(paper);
  const added = rowsFor(type, place.inside && isContentType(type));
  rows.splice(place.index, 0, ...added);
  const result = fromRows(paper, rows);
  const target = added.at(-1)!.node.id;
  return result ? { paper: result, open: target, focus: caretIn(target) } : refusal(rows);
}

/** One level deeper than the heading, at its end. */
export function addSubsection(paper: Paper, headingId: string): Change {
  const rows = toRows(paper);
  const index = indexOfNode(rows, headingId);
  const type = ([null, "subsection", "subsubsection"] as const)[rows[index]?.level ?? 0];
  return type ? addBox(paper, type, { index: groupEnd(rows, index), inside: false }) : null;
}

/** A paragraph right after this box; for a statement, first inside it. */
export function addParagraphAfter(paper: Paper, id: string): Change {
  if (id === paper.id) return addBox(paper, "paragraph", { index: 0, inside: false });
  const rows = toRows(paper);
  const index = indexOfNode(rows, id);
  const row = rows[index];
  return row ? addBox(paper, "paragraph", { index: index + 1, inside: row.level === INSIDE_LEVEL || isStatement(row.node) }) : null;
}

export function moveBox(paper: Paper, id: string, place: Place): Change {
  const rows = toRows(paper);
  const from = indexOfNode(rows, id);
  const row = rows[from];
  if (!row) return null;
  const end = groupEnd(rows, from);
  const inside = place.inside && isContent(row.node);
  const staysPut = place.index >= from && place.index <= end;
  if (staysPut && inside === (row.level === INSIDE_LEVEL)) return null;

  const group = rows.slice(from, end);
  if (row.level >= BLOCK_LEVEL) group[0] = { ...row, level: inside ? INSIDE_LEVEL : BLOCK_LEVEL };
  const rest = rows.toSpliced(from, end - from);
  const to = staysPut ? from : place.index > from ? place.index - (end - from) : place.index;
  // Between boxes inside a statement, anything that can't be inside goes after the statement
  const home = inside || rest[to]?.level !== INSIDE_LEVEL ? -1 : homeOf(rest, to);
  rest.splice(home < 0 ? to : groupEnd(rest, home), 0, ...group);
  const result = fromRows(paper, rest);
  return result ? { paper: result, open: id } : refusal(rest);
}

/** Where the Up button takes a box. A box steps into and out of statements; a minimized statement is stepped over. */
export function placeAbove(rows: Row[], id: string, minimized: ReadonlySet<string>): Place | null {
  const index = indexOfNode(rows, id);
  const row = rows[index];
  const above = rows[index - 1];
  if (!row || !above) return null;
  if (row.level === 1) {
    const section = sectionIndexAt(rows, index);
    return section > 0 ? { index: sectionStarts(rows)[section - 1]!, inside: false } : null;
  }
  if (row.level < BLOCK_LEVEL) {
    let to = index - 1;
    while (to > 0 && rows[to]!.level > row.level) to--;
    return { index: to, inside: false };
  }
  if (row.level === INSIDE_LEVEL) return { index: index - 1, inside: above.level === INSIDE_LEVEL };
  if (above.level !== INSIDE_LEVEL && !isStatement(above.node)) return { index: index - 1, inside: false };
  const statement = isStatement(above.node) ? index - 1 : homeOf(rows, index - 1);
  return isContent(row.node) && !minimized.has(rows[statement]!.node.id) ? { index, inside: true } : { index: statement, inside: false };
}

export function placeBelow(rows: Row[], id: string, minimized: ReadonlySet<string>): Place | null {
  const index = indexOfNode(rows, id);
  const row = rows[index];
  if (!row) return null;
  const end = groupEnd(rows, index);
  if (row.level === INSIDE_LEVEL) return rows[index + 1]?.level === INSIDE_LEVEL ? { index: index + 2, inside: true } : { index: index + 1, inside: false };
  const next = rows[end];
  if (!next) return null;
  if (next.level === row.level && row.level < BLOCK_LEVEL) return { index: groupEnd(rows, end), inside: false };
  if (row.level === BLOCK_LEVEL) {
    if (!isStatement(next.node)) return { index: end + 1, inside: false };
    return isContent(row.node) && !minimized.has(next.node.id) ? { index: end + 1, inside: true } : { index: groupEnd(rows, end), inside: false };
  }
  // Into the next heading, after the boxes directly under it
  let to = end + 1;
  while (to < rows.length && rows[to]!.level >= BLOCK_LEVEL) to++;
  return { index: to, inside: false };
}

/** Where a box dropped on another one in the outline goes: after a box, or under a heading. */
export function placeOnto(rows: Row[], id: string, targetId: string): Place | null {
  const from = indexOfNode(rows, id);
  const target = indexOfNode(rows, targetId);
  const row = rows[from];
  if (!row || target < 0 || (target >= from && target < groupEnd(rows, from))) return null;
  const targetRow = rows[target]!;
  if (row.level === 1) {
    const heading = sectionStarts(rows)[sectionIndexAt(rows, target)]!;
    if (heading === from) return null;
    return { index: heading > from ? groupEnd(rows, heading) : heading, inside: false };
  }
  if (targetRow.level >= BLOCK_LEVEL) {
    const statement = isStatement(targetRow.node) ? target : homeOf(rows, target);
    if (statement < 0) return { index: target + 1, inside: false };
    if (!isContent(row.node)) return { index: groupEnd(rows, statement), inside: false };
    return { index: statement === target ? groupEnd(rows, statement) : target + 1, inside: true };
  }
  if (row.level < BLOCK_LEVEL) return { index: groupEnd(rows, target), inside: false };
  let to = target + 1;
  while (to < rows.length && rows[to]!.level >= BLOCK_LEVEL) to++;
  return { index: to, inside: false };
}

/** `keepContents` deletes only the heading or the statement around its boxes. */
export function deleteBox(paper: Paper, id: string, keepContents = false): Change {
  const rows = toRows(paper);
  const index = indexOfNode(rows, id);
  const row = rows[index];
  if (!row) return null;
  const count = groupEnd(rows, index) - index;
  if (keepContents) for (let i = index + 1; rows[i]?.level === INSIDE_LEVEL; i++) rows[i] = { ...rows[i]!, level: BLOCK_LEVEL };
  rows.splice(index, keepContents ? 1 : count);
  const result = fromRows(paper, rows);
  if (!result) return refusal(rows);
  const name = BOX_NAMES[boxTypeOf(row)];
  const extra = count === 1 ? "" : keepContents ? " removed, its boxes kept" : ` and ${boxCount(count - 1)} deleted`;
  return { paper: result, notice: name + (extra || " deleted") };
}

export function duplicateBox(paper: Paper, id: string): Change {
  const rows = toRows(paper);
  const index = indexOfNode(rows, id);
  if (index < 0) return null;
  const end = groupEnd(rows, index);
  const group = rows.slice(index, end);
  const ids = new Map(group.map((row) => [row.node.id, newId()]));
  const copies = group.map((row) => ({ level: row.level, node: { ...withReferences(row.node, ids), id: ids.get(row.node.id)! } }));
  rows.splice(end, 0, ...copies);
  const result = fromRows(paper, rows);
  return result && { paper: result, open: ids.get(id)! };
}

/** References between the copied boxes point at the copies; all others keep their target. */
function withReferences<Node extends Section | Block>(node: Node, ids: Map<string, string>): Node {
  return JSON.parse(JSON.stringify(node), (_, value) =>
    value?.type === "reference" && ids.has(value.targetId) ? { ...value, targetId: ids.get(value.targetId) } : value,
  );
}

/** Replaces one box, or the paper's own title, authors and tags, leaving where it is alone. */
export function updateNode(paper: Paper, id: string, update: (node: Section | Block) => Section | Block): Paper {
  return fromRows(paper, toRows(paper).map((row) => (row.node.id === id ? { ...row, node: update(row.node) } : row))) ?? paper;
}
