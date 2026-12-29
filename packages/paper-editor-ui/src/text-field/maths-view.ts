import { mathsHtml } from "@thecontraction/paper-reader";
import type { Node } from "prosemirror-model";
import { TextSelection } from "prosemirror-state";
import type { EditorView, NodeView } from "prosemirror-view";

/** The small box a formula sits in. It shows the formula; clicking it, or moving the caret into it, opens its TeX. */
export class MathsView implements NodeView {
  readonly dom = document.createElement("span");
  private input: HTMLTextAreaElement | null = null;

  constructor(
    private node: Node,
    private readonly view: EditorView,
    private readonly getPos: () => number | undefined,
  ) {
    this.dom.className = `pe-maths${this.isDisplay ? " pe-maths-display" : ""}`;
    this.dom.title = "Click to edit";
    this.dom.addEventListener("click", () => this.open());
    this.draw();
  }

  private get isDisplay() {
    return this.node.type.name === "displayMath";
  }

  private get tex(): string {
    return this.node.attrs.tex;
  }

  private draw() {
    this.dom.innerHTML = this.tex.trim() === "" ? '<span class="pe-placeholder">maths</span>' : mathsHtml(this.tex, this.isDisplay);
  }

  update(node: Node) {
    if (node.type !== this.node.type) return false;
    const changed = node.attrs.tex !== this.tex;
    this.node = node;
    if (!this.input) {
      if (changed) this.draw();
    } else if (this.input.value !== this.tex) {
      this.input.value = this.tex;
      this.fit();
    }
    return true;
  }

  /** The caret moved onto the box. */
  selectNode() {
    // The view is still updating; moving focus now would confuse it
    queueMicrotask(() => this.open());
  }
  deselectNode() {}
  stopEvent() {
    return true;
  }
  ignoreMutation() {
    return true;
  }

  private open() {
    if (this.input) return;
    if (!this.dom.isConnected || this.view.isDestroyed) return;
    const input = document.createElement("textarea");
    input.value = this.tex;
    input.rows = 1;
    input.spellcheck = false;
    input.autocapitalize = "off";
    input.setAttribute("aria-label", this.isDisplay ? "Display maths" : "Inline maths");
    input.addEventListener("input", () => {
      if (/[\r\n]/.test(input.value) && !this.isDisplay) input.value = input.value.replace(/[\r\n]+/g, " ");
      this.fit();
      const pos = this.getPos();
      if (pos !== undefined) this.view.dispatch(this.view.state.tr.setNodeAttribute(pos, "tex", input.value));
    });
    input.addEventListener("keydown", (event) => this.onKey(event, input));
    input.addEventListener("blur", () => this.close());
    this.input = input;
    this.dom.replaceChildren(input);
    this.fit();
    input.focus({ preventScroll: true });
  }

  private onKey(event: KeyboardEvent, input: HTMLTextAreaElement) {
    if (event.isComposing || event.ctrlKey || event.metaKey) return;
    const atStart = input.selectionStart === 0 && input.selectionEnd === 0;
    const atEnd = input.selectionStart === input.value.length && input.selectionEnd === input.value.length;
    const leaves = (event.key === "Enter" && !event.shiftKey) || event.key === "Escape" || event.key === "$";
    if (leaves || (event.key === "ArrowRight" && atEnd && !event.shiftKey)) this.leave("after");
    else if ((event.key === "ArrowLeft" && atStart && !event.shiftKey) || (event.key === "Backspace" && input.value === "")) this.leave("before");
    else return;
    event.preventDefault();
    event.stopPropagation();
  }

  private leave(side: "before" | "after") {
    const pos = this.getPos();
    if (pos === undefined) return;
    const { state } = this.view;
    this.view.dispatch(state.tr.setSelection(TextSelection.create(state.doc, side === "after" ? pos + this.node.nodeSize : pos)));
    this.view.focus();
  }

  private close() {
    if (!this.input) return;
    this.input = null;
    // Leaving can be caused by the box being removed, so wait until that is done
    queueMicrotask(() => {
      const pos = this.dom.isConnected && !this.view.isDestroyed ? this.getPos() : undefined;
      if (pos === undefined || this.input) return;
      if (this.tex.trim() === "") this.view.dispatch(this.view.state.tr.delete(pos, pos + this.node.nodeSize));
      else this.draw();
    });
  }

  private fit() {
    if (!this.input) return;
    if (this.isDisplay) {
      this.input.style.height = "auto";
      this.input.style.height = `${this.input.scrollHeight}px`;
    } else {
      this.input.style.width = `${Math.max(2, this.input.value.length + 1)}ch`;
    }
  }
}

/** A reference reads as its target's current name, such as "Theorem 2". */
export class ReferenceView implements NodeView {
  readonly dom = document.createElement("span");
  constructor(
    private readonly node: Node,
    labels: ReadonlyMap<string, string>,
  ) {
    this.dom.dataset.reference = node.attrs.targetId;
    showLabel(this.dom, labels);
  }
  update(node: Node) {
    return node.type === this.node.type && node.attrs.targetId === this.node.attrs.targetId;
  }
  ignoreMutation() {
    return true;
  }
}

function showLabel(element: HTMLElement, labels: ReadonlyMap<string, string>) {
  const label = labels.get(element.dataset.reference ?? "");
  element.textContent = label ?? "Missing reference";
  element.className = `pe-reference${label === undefined ? " pe-reference-missing" : ""}`;
}

export const refreshReferences = (view: EditorView, labels: ReadonlyMap<string, string>) =>
  view.dom.querySelectorAll<HTMLElement>("[data-reference]").forEach((element) => showLabel(element, labels));
