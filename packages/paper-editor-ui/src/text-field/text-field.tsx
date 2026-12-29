import type { Flow } from "@thecontraction/paper-contracts";
import { chainCommands, deleteSelection, joinBackward, selectAll, selectNodeBackward, splitBlock, toggleMark } from "prosemirror-commands";
import { keymap } from "prosemirror-keymap";
import { EditorState, Selection, TextSelection } from "prosemirror-state";
import { EditorView } from "prosemirror-view";
import { useContext, useEffect, useLayoutEffect, useRef } from "react";
import { useOptionalEditor } from "../state/editor-context";
import { aroundSelection, copySelection, insertLines, readPasted } from "./clipboard";
import { FieldsContext, type FieldHandle } from "./fields-context";
import { MathsView, ReferenceView, refreshReferences } from "./maths-view";
import type { FieldFormat } from "./schema";

export interface TextFieldProps<Value> {
  /** The box, and which of its fields this is: how a change says where the caret goes. */
  nodeId: string;
  name: string;
  format: FieldFormat<Value>;
  value: Value;
  onChange: (value: Value) => void;
  label: string;
  placeholder?: string;
  className?: string;
  /** False where bold isn't offered, such as in headings. */
  canBeBold?: boolean;
  /** Enter, or pasting several paragraphs. The last part goes in front of `after`, with the caret in between. */
  onSplit?: (parts: Flow[][], after: Flow[]) => void;
  /** Backspace at the start of the field. */
  onJoin?: () => void;
}

const NO_LABELS: ReadonlyMap<string, string> = new Map();

/** A field for formatted text with maths and reference boxes in it. */
export function TextField<Value>(props: TextFieldProps<Value>) {
  const { nodeId, name, format, value, label, placeholder = "", className = "" } = props;
  const editor = useOptionalEditor();
  const labels = editor?.labels ?? NO_LABELS;
  const fields = useContext(FieldsContext);
  const mount = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const latest = useRef({ props, labels, fields });
  /** The value the field shows; when the paper has another one, it was changed from outside. */
  const shown = useRef(value);

  useLayoutEffect(() => {
    latest.current = { props, labels, fields };
  });

  useLayoutEffect(() => {
    const isList = "item" in format.schema.nodes;
    const { bold, italic } = format.schema.marks;
    const isBoldAllowed = () => latest.current.props.canBeBold !== false;
    const swallow = () => true;

    const view: EditorView = new EditorView(mount.current, {
      state: EditorState.create({
        doc: format.toDoc(shown.current),
        plugins: [
          keymap({
            "Mod-b": (editorState, dispatch) => !isBoldAllowed() || toggleMark(bold!)(editorState, dispatch),
            "Mod-i": toggleMark(italic!),
            "Mod-a": selectAll,
            Enter: isList ? splitBlock : swallow,
            "Shift-Enter": isList ? splitBlock : swallow,
            Backspace: isList ? chainCommands(deleteSelection, joinBackward, selectNodeBackward) : deleteSelection,
          }),
        ],
      }),
      nodeViews: {
        inlineMath: (node, editorView, getPos) => new MathsView(node, editorView, getPos),
        displayMath: (node, editorView, getPos) => new MathsView(node, editorView, getPos),
        reference: (node) => new ReferenceView(node, latest.current.labels),
      },
      dispatchTransaction(transaction) {
        view.updateState(view.state.apply(transaction));
        if (transaction.docChanged && !transaction.getMeta("fromPaper")) {
          shown.current = format.fromDoc(view.state.doc);
          latest.current.props.onChange(shown.current);
        }
        if (view.hasFocus()) latest.current.fields?.setActive(handle);
      },
      handleKeyDown(_, event) {
        const { onSplit, onJoin } = latest.current.props;
        if (event.ctrlKey || event.metaKey || event.altKey) return false;
        if (event.key === "Enter" && onSplit) {
          const { before, after } = aroundSelection(view);
          onSplit([before, []], after);
          return true;
        }
        const { selection } = view.state;
        if (event.key === "Backspace" && onJoin && selection.empty && selection.from === 0) {
          onJoin();
          return true;
        }
        return false;
      },
      handleTextInput: (_, from, to, text) => replaceTypedMaths(view, from, to, text),
      handlePaste(_, event) {
        const { onSplit } = latest.current.props;
        if (!event.clipboardData) return true;
        const lines = readPasted(event.clipboardData, isList);
        if (onSplit && lines.length > 1) {
          const { before, after } = aroundSelection(view);
          onSplit([[...before, ...lines[0]!], ...lines.slice(1)], after);
        } else {
          insertLines(view, lines);
        }
        return true;
      },
      // Dragging text between fields would bypass the paper's operations; boxes have their own way to move
      handleDrop: () => true,
      handleDOMEvents: {
        copy: (_, event) => copySelection(view, event),
        cut: (_, event) => copySelection(view, event),
        focus: () => {
          latest.current.fields?.setActive(handle);
          return false;
        },
      },
    });

    const handle: FieldHandle = {
      marks: () => {
        const { selection, storedMarks, doc } = view.state;
        const isOn = (mark: typeof bold) =>
          selection.empty ? mark!.isInSet(storedMarks ?? selection.$from.marks()) !== undefined : doc.rangeHasMark(selection.from, selection.to, mark!);
        return { bold: isOn(bold), italic: isOn(italic) };
      },
      toggle: (mark) => {
        toggleMark(format.schema.marks[mark]!)(view.state, view.dispatch);
        view.focus();
      },
      insertMaths: (display) => {
        const type = format.schema.nodes[display ? "displayMath" : "inlineMath"];
        if (!type) return;
        const { from, to } = view.state.selection;
        const selected = view.state.doc.textBetween(from, to, " ", (node) => node.attrs.tex ?? "");
        const maths = type.create({ tex: selected });
        // Opened by hand: the caret may already be on another box
        view.dispatch(view.state.tr.replaceSelectionWith(maths, false));
        const element = view.nodeDOM(from);
        if (element instanceof HTMLElement) element.click();
      },
      insertReference: (targetId) => {
        view.dispatch(view.state.tr.replaceSelectionWith(format.schema.node("reference", { targetId }), false));
        view.focus();
      },
    };
    viewRef.current = view;
    const unregister = latest.current.fields?.register(handle);
    return () => {
      unregister?.();
      viewRef.current = null;
      view.destroy();
    };
  }, [format]);

  useLayoutEffect(() => {
    viewRef.current?.setProps({
      attributes: ({ doc }) => ({
        class: "pe-text",
        role: "textbox",
        "aria-label": label,
        "aria-multiline": "item" in format.schema.nodes ? "true" : "false",
        "data-placeholder": placeholder,
        ...(doc.textContent === "" && doc.childCount === ("item" in format.schema.nodes ? 1 : 0) && !doc.firstChild?.childCount && { "data-empty": "" }),
      }),
    });
  }, [label, placeholder, format]);

  useLayoutEffect(() => {
    const view = viewRef.current;
    if (!view || value === shown.current) return;
    shown.current = value;
    // Only what differs is replaced, so a maths box that is being edited stays open
    const doc = format.toDoc(value);
    const start = view.state.doc.content.findDiffStart(doc.content);
    const end = view.state.doc.content.findDiffEnd(doc.content);
    if (start === null || end === null) return;
    const overlap = Math.max(0, start - Math.min(end.a, end.b));
    const transaction = view.state.tr.replace(start, end.a + overlap, doc.slice(start, end.b + overlap));
    if (view.hasFocus()) transaction.setSelection(Selection.near(transaction.doc.resolve(Math.min(end.b + overlap, transaction.doc.content.size)), -1));
    view.dispatch(transaction.setMeta("fromPaper", true));
  }, [value, format]);

  useEffect(() => {
    if (viewRef.current) refreshReferences(viewRef.current, labels);
  }, [labels]);

  const focus = editor?.state.focus;
  // A layout effect, so the caret is there before the next key is
  useLayoutEffect(() => {
    const view = viewRef.current;
    if (!view || focus?.id !== nodeId || focus.field !== name) return;
    const { doc, tr } = view.state;
    const selection =
      focus.caret === "start" ? Selection.atStart(doc) : focus.caret === "end" ? Selection.atEnd(doc) : TextSelection.near(doc.resolve(Math.min(focus.caret, doc.content.size)));
    view.dispatch(tr.setSelection(selection));
    view.focus();
  }, [focus, nodeId, name]);

  return <div ref={mount} className={`pe-field ${className}`} />;
}

const TYPED_MATHS = /(?<!\\)\$(?!\s)([^$\ufffc]+)(?<!\s)\$$|\\\(([^\ufffc]+?)\\\)$|\\\[([^\ufffc]+?)\\\]$/;

/** Typing `$x$`, `\(x\)` or `\[x\]` makes a maths box, and `\$` a dollar sign. */
function replaceTypedMaths(view: EditorView, from: number, to: number, text: string): boolean {
  if (!/[$)\]]$/.test(text)) return false;
  const { tr, schema, doc } = view.state;
  const $from = doc.resolve(from);
  // Each box counts as one character, so places in this string are places in the text
  const before = $from.parent.textBetween(0, $from.parentOffset, undefined, "\ufffc") + text;
  if (before.endsWith("\\$")) {
    view.dispatch(tr.insertText("$", from - 1, to));
    return true;
  }
  const match = TYPED_MATHS.exec(before);
  if (!match) return false;
  const display = match[3] !== undefined && schema.nodes.displayMath;
  const maths = (display || schema.nodes.inlineMath)!.create({ tex: (match[1] ?? match[2] ?? match[3] ?? "").trim() });
  view.dispatch(tr.replaceWith($from.start() + match.index, to, maths).scrollIntoView());
  return true;
}
