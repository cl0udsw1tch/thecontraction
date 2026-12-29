import { statementTypeSchema, type Block, type Section, type StatementType } from "@thecontraction/tex-editor-contracts";
import { INSIDE_LEVEL, type Row } from "./rows";

const HEADING_TYPES = ["section", "subsection", "subsubsection"] as const;
export type HeadingType = (typeof HEADING_TYPES)[number];
/** What the box menu offers. Headings are one node type in the paper, and their level is their depth. */
export type BoxType = HeadingType | Block["type"];

export const BOX_NAMES: Record<BoxType, string> = {
  section: "Section",
  subsection: "Subsection",
  subsubsection: "Subsubsection",
  paragraph: "Paragraph",
  list: "List",
  rawTex: "Raw TeX",
  definition: "Definition",
  theorem: "Theorem",
  lemma: "Lemma",
  proposition: "Proposition",
  corollary: "Corollary",
  proof: "Proof",
  example: "Example",
  remark: "Remark",
  equation: "Equation",
  figure: "Graphic",
  table: "Table",
};

export const BOX_GROUPS: { name: string; types: readonly BoxType[] }[] = [
  { name: "Headings", types: HEADING_TYPES },
  { name: "Text", types: ["paragraph", "list", "rawTex"] },
  { name: "Statements", types: statementTypeSchema.options },
  { name: "Maths and media", types: ["equation", "figure", "table"] },
];

/** 1 to 3, or null when the type isn't a heading. */
export const headingLevel = (type: BoxType) => {
  const index = HEADING_TYPES.indexOf(type as HeadingType);
  return index < 0 ? null : index + 1;
};
export const isStatementType = (type: BoxType): type is StatementType => (statementTypeSchema.options as readonly string[]).includes(type);
export const isContentType = (type: BoxType) => headingLevel(type) === null && !isStatementType(type);

export const boxTypeOf = ({ level, node }: Row): BoxType => (node.type === "section" ? HEADING_TYPES[level - 1]! : node.type);
export const boxTypesAllowed = (row: Row, type: BoxType) => row.level !== INSIDE_LEVEL || isContentType(type);

export function newId(): string {
  // randomUUID only exists on https and localhost
  return `n${Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}

export function createNode(type: BoxType): Section | Block {
  const base = { id: newId(), tags: [] };
  if (headingLevel(type) !== null) return { ...base, type: "section", title: [], numbered: true, blocks: [], sections: [] };
  if (isStatementType(type)) return { ...base, type, name: [], blocks: [] };
  switch (type) {
    case "list":
      return { ...base, type, ordered: false, items: [[]] };
    case "equation":
      return { ...base, type, tex: "", numbered: true };
    case "figure":
      return { ...base, type, file: null, width: 70, caption: [] };
    case "table":
      return { ...base, type, caption: [], rows: [[[], []], [[], []]] };
    case "rawTex":
      return { ...base, type, tex: "" };
    default:
      return { ...base, type: "paragraph", content: [] };
  }
}
