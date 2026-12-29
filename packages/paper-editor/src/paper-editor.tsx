"use client";

import type { Paper } from "@thecontraction/tex-editor-contracts";
import type { ImageUrl } from "@thecontraction/paper-ui";
import { Button } from "@thecontraction/ui-components/button";
import { Pager } from "@thecontraction/ui-components/pager";
import { SegmentedControl } from "@thecontraction/ui-components/segmented-control";
import { Toast } from "@thecontraction/ui-components/toast";
import { useEffect, useLayoutEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent, type RefObject } from "react";
import { BoxList } from "./boxes/box-list";
import { useBoxDrag, type DragActions } from "./boxes/use-box-drag";
import { BOX_NAMES, boxTypeOf } from "./document/box-types";
import { BLOCK_LEVEL, ancestors, groupEnd, indexOfNode, isContent, sectionIndexAt, toRows } from "./document/rows";
import { addParagraphAfter, moveBox, placeOnto } from "./document/structure";
import { toPlainText } from "./document/text";
import { OutlineIcon, RedoIcon, UndoIcon } from "./icons";
import { InlineText } from "./inline-text";
import { Outline } from "./outline/outline";
import { Preview } from "./preview/preview";
import { EditorContext, useEditorState, type Editor, type UploadImage } from "./state/editor-context";

export interface PaperEditorProps {
  /** A valid paper. Read once: to load another one, give the editor a new `key`. */
  initialPaper: Paper;
  /** Called after every change, with a paper that is always valid. */
  onChange: (paper: Paper) => void;
  /** The address of an image named in a figure, or undefined when there is no such image. */
  imageUrl: ImageUrl;
  /** Stores an image and gives back the name to keep in the paper. Without it, images can't be chosen. */
  uploadImage?: UploadImage;
  className?: string;
}

type View = "write" | "split" | "read";
const VIEWS = [
  { value: "write", label: "Write" },
  { value: "split", label: "Split" },
  { value: "read", label: "Read" },
] as const;

/** Edits a paper as boxes, beside a preview. Fills its container, which must have a height. */
export function PaperEditor({ initialPaper, onChange, imageUrl, uploadImage, className = "" }: PaperEditorProps) {
  const editor = useEditorState(initialPaper, imageUrl, uploadImage);
  const { state, dispatch, rows } = editor;
  const { paper } = state;
  const root = useRef<HTMLDivElement>(null);
  const width = useWidth(root);
  const [chosenView, setView] = useState<View>("split");
  const [isOutlineOpen, setOutlineOpen] = useState(false);
  const canSplit = width >= 820;
  const view = chosenView === "split" && !canSplit ? "write" : chosenView;
  const isWide = width >= 1100;
  const sectionIndex = Math.max(0, paper.sections.findIndex((section) => section.id === state.sectionId));

  const reported = useRef(paper);
  useEffect(() => {
    if (reported.current === paper) return;
    reported.current = paper;
    onChange(paper);
  }, [paper, onChange]);

  useBoxDrag(root, useDragActions(editor));
  const opening = useOpening(editor);

  const onKeyDown = (event: KeyboardEvent) => {
    opening.onKeyDown();
    const key = event.key.toLowerCase();
    if ((event.ctrlKey || event.metaKey) && !event.altKey && (key === "z" || key === "y")) {
      event.preventDefault();
      dispatch({ type: key === "y" || event.shiftKey ? "redo" : "undo" });
    } else if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      const id = (event.target as Element).closest<HTMLElement>("[data-box-id]")?.dataset.boxId;
      if (id === undefined) return;
      event.preventDefault();
      dispatch({ type: "change", operation: (current) => addParagraphAfter(current, id) });
    } else if (event.key === "Escape") {
      if (event.target instanceof HTMLElement) event.target.blur();
      dispatch({ type: "open", id: null, from: "box" });
      setOutlineOpen(false);
    }
  };

  return (
    <EditorContext value={editor}>
      <div
        ref={root}
        className={`pe ${className}`}
        data-view={view}
        data-wide={isWide || undefined}
        data-measured={width > 0 || undefined}
        onKeyDown={onKeyDown}
        onFocus={opening.onFocus}
        onPointerDownCapture={opening.onPointerDown}
        onClick={(event) => {
          if (isOutlineOpen && !(event.target as Element).closest(".pe-outline, .pe-outline-button")) setOutlineOpen(false);
          if (view !== "read") opening.onClick(event);
        }}
      >
        <header className="pe-header">
          {!isWide && (
            <Button variant="ghost" size="icon" className="pe-outline-button" aria-label="Contents" aria-expanded={isOutlineOpen} onClick={() => setOutlineOpen(!isOutlineOpen)}>
              <OutlineIcon />
            </Button>
          )}
          <h1>{paper.title.length > 0 ? <InlineText content={paper.title} /> : "Untitled paper"}</h1>
          <Button variant="ghost" size="icon" aria-label="Undo" disabled={state.past.length === 0} onClick={() => dispatch({ type: "undo" })}>
            <UndoIcon />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Redo" disabled={state.future.length === 0} onClick={() => dispatch({ type: "redo" })}>
            <RedoIcon />
          </Button>
          <SegmentedControl aria-label="View" options={canSplit ? VIEWS : VIEWS.filter(({ value }) => value !== "split")} value={view} onChange={setView} />
        </header>
        <div className="pe-panes">
          {(isWide || isOutlineOpen) && (
            <Outline
              onPick={(id) => {
                setOutlineOpen(false);
                const isSection = rows[indexOfNode(rows, id)]?.level === 1;
                if (view === "read" || isSection) dispatch({ type: "showSection", index: sectionIndexAt(rows, indexOfNode(rows, id)) });
                if (view !== "read") dispatch({ type: "open", id, from: "outline" });
              }}
            />
          )}
          {view !== "read" && <BoxList sectionIndex={sectionIndex} />}
          {view !== "write" && <Preview only={view === "read" ? sectionIndex : null} />}
        </div>
        <Pager noun="Section" page={sectionIndex + 1} pageCount={paper.sections.length} onPageChange={(page) => dispatch({ type: "showSection", index: page - 1 })} />
        {state.notice && (
          <Toast
            key={state.notice.request}
            className="absolute bottom-18"
            onClose={() => dispatch({ type: "dismissNotice" })}
            {...(state.notice.canUndo && { action: { label: "Undo", onClick: () => dispatch({ type: "undo" }) } })}
          >
            {state.notice.text}
          </Toast>
        )}
      </div>
    </EditorContext>
  );
}

function useWidth(element: RefObject<HTMLElement | null>): number {
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    setWidth(element.current!.clientWidth);
    const observer = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width));
    observer.observe(element.current!);
    return () => observer.disconnect();
  }, [element]);
  return width;
}

const CONTROL = "button, a, input, select, textarea, label, .pe-menu, .pe-outline, [data-node-id]";

/** One box is open at a time: a click in a box opens it, a click on nothing closes it, and so does moving there with the keyboard. */
function useOpening({ state, dispatch }: Editor) {
  const isPointerDown = useRef(false);
  /** Where the press began: selecting text can end outside the box. */
  const pressedIn = useRef<Element | null>(null);
  const boxOf = (element: Element | null) => element?.closest<HTMLElement>("[data-box-id]") ?? element?.closest(".pe-statement")?.querySelector<HTMLElement>("[data-box-id]");

  return {
    onPointerDown: (event: { target: EventTarget }) => {
      isPointerDown.current = true;
      pressedIn.current = event.target as Element;
    },
    onKeyDown: () => {
      isPointerDown.current = false;
    },
    onClick: (event: MouseEvent) => {
      const pressed = pressedIn.current;
      const target = event.target as Element;
      pressedIn.current = null;
      isPointerDown.current = false;
      if (event.defaultPrevented) return;
      const box = boxOf(pressed) ?? boxOf(target);
      // These do their own thing, which may be to open another box
      if (target.closest(".pe-top button, .pe-gap, .pe-menu, .pe-question")) return;
      if (box?.dataset.boxId === state.openId && target.closest("button, select")) return;
      if (box) dispatch({ type: "open", id: box.dataset.boxId!, from: "box" });
      else if (!target.closest(CONTROL) && !pressed?.closest(CONTROL)) dispatch({ type: "open", id: null, from: "box" });
    },
    onFocus: (event: FocusEvent) => {
      const target = event.target as Element;
      if (isPointerDown.current || target.closest(".pe-top button, .pe-question")) return;
      const box = target.closest<HTMLElement>("[data-box-id]");
      if (box) dispatch({ type: "open", id: box.dataset.boxId!, from: "box" });
    },
  };
}

function useDragActions({ rows, dispatch }: Editor): RefObject<DragActions> {
  const actions: DragActions = {
    fitsInside: (id) => {
      const row = rows[indexOfNode(rows, id)];
      return row !== undefined && isContent(row.node);
    },
    group: (id) => {
      const index = indexOfNode(rows, id);
      return new Set(rows.slice(index, groupEnd(rows, index)).map((row) => row.node.id));
    },
    dropAt: (id, place) =>
      dispatch({
        type: "change",
        operation: (paper) => {
          const current = toRows(paper);
          // Above a section's heading is the section before it, which isn't shown: the box goes under the heading
          const from = indexOfNode(current, id);
          const isAboveHeading = place.index < from && current[place.index]?.level === 1 && sectionIndexAt(current, place.index) > 0;
          const goesUnder = isAboveHeading && !place.inside && current[from]!.level > 1;
          return moveBox(paper, id, goesUnder ? { index: place.index + 1, inside: false } : place);
        },
      }),
    dropOnOutline: (id, targetId) =>
      dispatch({
        type: "change",
        stay: true,
        operation: (paper) => {
          const current = toRows(paper);
          const place = placeOnto(current, id, targetId);
          const change = place && moveBox(paper, id, place);
          if (!change || "refused" in change) return change;
          const next = toRows(change.paper);
          const index = indexOfNode(next, id);
          const parent = next[ancestors(next, index)[0] ?? -1];
          if (!parent || next[index]!.level < BLOCK_LEVEL) return change;
          const name = parent.node.type === "section" ? toPlainText(parent.node.title, new Map()) || "an untitled section" : `the ${BOX_NAMES[boxTypeOf(parent)].toLowerCase()}`;
          return { ...change, notice: `Moved to ${name}` };
        },
      }),
  };
  const latest = useRef(actions);
  useLayoutEffect(() => {
    latest.current = actions;
  });
  return latest;
}
