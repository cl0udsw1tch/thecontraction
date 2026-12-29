import type { Flow } from "@thecontraction/tex-editor-contracts";
import { Fragment, Slice } from "prosemirror-model";
import type { EditorView } from "prosemirror-view";
import { parseParagraphs, parseTexText, plainText, tidyText, toTexSource } from "../document/text";
import { fromFragment, linesSchema, toLines, toNodes } from "./schema";

/** Carries text between fields unchanged. Other programs get the plain text beside it. */
const OWN_TYPE = "application/x-paper-text";

export function copySelection(view: EditorView, event: ClipboardEvent): boolean {
  if (view.state.selection.empty || !event.clipboardData) return false;
  const lines = toLines(view.state.selection.content().content);
  event.clipboardData.setData(OWN_TYPE, JSON.stringify(lines));
  event.clipboardData.setData("text/plain", lines.map(toSourceOrText).join("\n"));
  event.preventDefault();
  if (event.type === "cut") view.dispatch(view.state.tr.deleteSelection().scrollIntoView());
  return true;
}

/** Text without maths or references is copied as it reads, with nothing escaped. */
const toSourceOrText = (line: Flow[]) => (line.every((part) => part.type === "text") ? line.map((part) => part.type === "text" && part.text).join("") : toTexSource(line));

export function readPasted(data: DataTransfer, isList: boolean): Flow[][] {
  const own = data.getData(OWN_TYPE);
  if (own) {
    try {
      const lines = linesSchema.safeParse(JSON.parse(own));
      if (lines.success) return lines.data;
    } catch {
      // Not ours after all: use the plain text
    }
  }
  const text = data.getData("text/plain");
  if (!isList) return parseParagraphs(text);
  return text.split(/[\r\n]+/).filter((line) => line.trim() !== "").map((line) => parseTexText(line));
}

export function insertLines(view: EditorView, lines: Flow[][]): void {
  const { schema, tr } = view.state;
  const item = schema.nodes.item;
  if (item && lines.length > 1) {
    tr.replaceSelection(new Slice(Fragment.from(lines.map((line) => item.create(null, toNodes(schema, line)))), 1, 1));
  } else {
    const oneLine = tidyText(lines.flatMap((line, index) => (index === 0 ? line : [plainText(" "), ...line])));
    tr.replaceSelection(new Slice(Fragment.from(toNodes(schema, oneLine)), 0, 0));
  }
  view.dispatch(tr.scrollIntoView());
}

/** The text on both sides of the selection, in a field with one line. */
export const aroundSelection = ({ state: { doc, selection } }: EditorView) => ({
  before: fromFragment(doc.cut(0, selection.from).content),
  after: fromFragment(doc.cut(selection.to).content),
});
