import { flowSchema, type Flow, type Inline } from "@thecontraction/tex-editor-contracts";
import { Fragment, Schema, type Node, type NodeSpec } from "prosemirror-model";
import { tidyText, withoutDisplayMaths } from "../document/text";

/*
 * Two kinds of field: one line of text (a paragraph, a title, a caption, ...) and a list with an item per line.
 * What a field may hold is part of its schema, so display maths can't get into a caption by any route.
 */
const atom = (type: string, attribute: string): NodeSpec => ({
  inline: true,
  group: "inline",
  atom: true,
  attrs: { [attribute]: {} },
  toDOM: (node) => ["span", { "data-atom": type, "data-value": node.attrs[attribute] }],
});
const marks = {
  bold: { toDOM: () => ["strong", 0] as const, parseDOM: [{ tag: "strong" }, { tag: "b" }] },
  italic: { toDOM: () => ["em", 0] as const, parseDOM: [{ tag: "em" }, { tag: "i" }] },
};
const inlineNodes = { text: { group: "inline" }, inlineMath: atom("inlineMath", "tex"), reference: atom("reference", "targetId") };
const flowNodes = { ...inlineNodes, displayMath: atom("displayMath", "tex") };

const inline = new Schema({ nodes: { doc: { content: "inline*" }, ...inlineNodes }, marks });
const flow = new Schema({ nodes: { doc: { content: "inline*" }, ...flowNodes }, marks });
const list = new Schema({
  nodes: { doc: { content: "item+" }, item: { content: "inline*", toDOM: () => ["li", 0], parseDOM: [{ tag: "li" }] }, ...flowNodes },
  marks,
});

/** How a field's value in the paper becomes an editable document and back. */
export interface FieldFormat<Value> {
  schema: Schema;
  toDoc: (value: Value) => Node;
  fromDoc: (doc: Node) => Value;
}
export const inlineFormat: FieldFormat<Inline[]> = {
  schema: inline,
  toDoc: (value) => inline.node("doc", null, toNodes(inline, value)),
  fromDoc: (doc) => withoutDisplayMaths(fromFragment(doc.content)),
};
export const flowFormat: FieldFormat<Flow[]> = {
  schema: flow,
  toDoc: (value) => flow.node("doc", null, toNodes(flow, value)),
  fromDoc: (doc) => fromFragment(doc.content),
};
export const listFormat: FieldFormat<Flow[][]> = {
  schema: list,
  toDoc: (items) => list.node("doc", null, (items.length > 0 ? items : [[]]).map((item) => list.node("item", null, toNodes(list, item)))),
  fromDoc: (doc) => toLines(doc.content),
};

export function toNodes(schema: Schema, value: Flow[]): Node[] {
  const allowed = schema.nodes.displayMath ? value : withoutDisplayMaths(value);
  return allowed.map((part) => {
    if (part.type !== "text") return schema.node(part.type, part.type === "reference" ? { targetId: part.targetId } : { tex: part.tex });
    return schema.text(part.text, [...(part.bold ? [schema.mark("bold")] : []), ...(part.italic ? [schema.mark("italic")] : [])]);
  });
}

export function fromFragment(fragment: Fragment): Flow[] {
  const parts: Flow[] = [];
  fragment.forEach((node) => {
    if (node.isText) {
      const has = (mark: string) => node.marks.some(({ type }) => type.name === mark);
      parts.push({ type: "text", text: node.text!.replace(/[\r\n]+/g, " "), ...(has("bold") && { bold: true }), ...(has("italic") && { italic: true }) });
    } else {
      parts.push({ type: node.type.name, ...node.attrs } as Flow);
    }
  });
  return tidyText(parts);
}

/** A list's items, or the one line of any other field. */
export function toLines(fragment: Fragment): Flow[][] {
  if (fragment.firstChild?.type.name !== "item") return [fromFragment(fragment)];
  const lines: Flow[][] = [];
  fragment.forEach((item) => lines.push(fromFragment(item.content)));
  return lines;
}

export const linesSchema = flowSchema.array().array();
