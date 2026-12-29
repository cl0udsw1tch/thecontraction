import type { Paper } from "@thecontraction/tex-editor-contracts";
import type { Change, FocusTarget } from "../document/change";
import { ancestors, groupEnd, indexOfNode, sectionIndexAt, toRows, type Row } from "../document/rows";
import type { Place } from "../document/structure";

type Moment = Pick<EditorState, "paper" | "openId" | "sectionId">;
/** Where an open box was chosen. The other panes scroll to it; the pane it was chosen in stays still. */
export type OpenedFrom = "box" | "outline" | "preview" | "change";

export interface EditorState {
  paper: Paper;
  past: Moment[];
  future: Moment[];
  /** The field being typed in: quick typing in one field is undone in one step. */
  typing: { field: string; time: number } | null;
  /** The open box; the paper's own id for the box with the title. */
  openId: string | null;
  opened: { from: OpenedFrom; request: number };
  /** The top-level section shown. */
  sectionId: string;
  minimized: ReadonlySet<string>;
  /** Where the menu for adding a box is open. */
  addingAt: Place | null;
  /** The box waiting for an answer on what to do with its contents. */
  deletingId: string | null;
  focus: (FocusTarget & { request: number }) | null;
  notice: { text: string; canUndo: boolean; request: number } | null;
}

export type EditorAction =
  /** `stay`: keep showing this section even when the box went to another one. */
  | { type: "change"; operation: (paper: Paper) => Change; stay?: boolean }
  /** A change inside one box, which needs no change of view. */
  | { type: "edit"; field: string; update: (paper: Paper) => Paper; typing?: boolean; time: number }
  | { type: "open"; id: string | null; from: OpenedFrom }
  | { type: "showSection"; index: number }
  | { type: "toggleMinimized"; id: string }
  | { type: "addAt"; place: Place | null }
  | { type: "askDelete"; id: string | null }
  | { type: "undo" }
  | { type: "redo" }
  | { type: "notify"; text: string }
  | { type: "dismissNotice" };

const TYPING_PAUSE = 900;
const MAX_UNDO = 200;

export const initialState = (paper: Paper): EditorState => ({
  paper,
  past: [],
  future: [],
  typing: null,
  openId: null,
  opened: { from: "box", request: 0 },
  sectionId: paper.sections[0]!.id,
  minimized: new Set(),
  addingAt: null,
  deletingId: null,
  focus: null,
  notice: null,
});

/** Counts up, so asking for the same thing twice is seen as two requests. */
let requests = 0;
const newRequest = () => ++requests;

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case "change": {
      const change = action.operation(state.paper);
      if (!change) return state;
      if ("refused" in change) return { ...state, notice: { text: change.refused, canUndo: false, request: newRequest() } };
      const shown = show({ ...state, ...remember(state), paper: change.paper }, state, change.open ?? null, action.stay);
      return {
        ...shown,
        focus: change.focus ? { ...change.focus, request: newRequest() } : null,
        notice: change.notice ? { text: change.notice, canUndo: true, request: newRequest() } : null,
      };
    }
    case "edit": {
      const paper = action.update(state.paper);
      if (paper === state.paper) return state;
      const continues = action.typing && state.typing?.field === action.field && action.time - state.typing.time < TYPING_PAUSE;
      return {
        ...state,
        ...(continues ? { future: [] } : remember(state)),
        paper,
        typing: action.typing ? { field: action.field, time: action.time } : null,
        notice: null,
      };
    }
    case "open": {
      if (action.id === state.openId && action.from === "box" && !state.addingAt && !state.deletingId) return state;
      const closed = { ...state, openId: null, addingAt: null, deletingId: null, focus: null };
      return action.id === null ? closed : { ...show(closed, state, action.id), opened: { from: action.from, request: newRequest() } };
    }
    case "showSection": {
      const section = state.paper.sections[action.index];
      return section ? { ...state, sectionId: section.id, openId: null, addingAt: null, deletingId: null, focus: null } : state;
    }
    case "toggleMinimized": {
      const minimized = new Set(state.minimized);
      if (!minimized.delete(action.id)) minimized.add(action.id);
      const rows = toRows(state.paper);
      const openIsHidden = state.openId !== null && hiddenIds(rows, minimized).has(state.openId);
      return { ...state, minimized, openId: openIsHidden ? null : state.openId, addingAt: null, deletingId: null, focus: null };
    }
    case "addAt":
      return { ...state, addingAt: action.place, deletingId: null, notice: null };
    case "askDelete":
      return action.id === null ? { ...state, deletingId: null } : { ...show(state, state, action.id), addingAt: null, deletingId: action.id };
    case "undo":
    case "redo": {
      const [from, to] = action.type === "undo" ? (["past", "future"] as const) : (["future", "past"] as const);
      const moment = state[from].at(-1);
      if (!moment) return state;
      const next = {
        ...state,
        paper: moment.paper,
        sectionId: moment.sectionId,
        typing: null,
        focus: null,
        notice: null,
        addingAt: null,
        deletingId: null,
        [from]: state[from].slice(0, -1),
        [to]: [...state[to], momentOf(state)],
      };
      return show(next, state, moment.openId);
    }
    case "notify":
      return { ...state, notice: { text: action.text, canUndo: false, request: newRequest() } };
    case "dismissNotice":
      return { ...state, notice: null };
  }
}

const momentOf = ({ paper, openId, sectionId }: EditorState): Moment => ({ paper, openId, sectionId });

const remember = (state: EditorState) => ({ past: [...state.past, momentOf(state)].slice(-MAX_UNDO), future: [], typing: null, addingAt: null, deletingId: null });

/** Opens a box in `next` and shows it. Boxes that could be seen before stay visible, whatever heading they end up under. */
function show(next: EditorState, previous: EditorState, openId: string | null, stay = false): EditorState {
  const rows = toRows(next.paper);
  const sectionOf = (id: string) => (id === next.paper.id ? next.paper.sections[0]!.id : next.paper.sections[sectionIndexAt(rows, indexOfNode(rows, id))]!.id);
  const exists = openId !== null && (openId === next.paper.id || indexOfNode(rows, openId) >= 0);

  let { sectionId } = next;
  if (exists && !stay) sectionId = sectionOf(openId);
  else if (!next.paper.sections.some((section) => section.id === sectionId)) {
    const old = previous.paper.sections.findIndex((section) => section.id === previous.sectionId);
    sectionId = next.paper.sections[Math.min(Math.max(0, old - 1), next.paper.sections.length - 1)]!.id;
  }
  const isShown = exists && sectionOf(openId) === sectionId;

  const before = toRows(previous.paper);
  const wasHidden = hiddenIds(before, previous.minimized);
  const visible = new Set(before.filter((row) => !wasHidden.has(row.node.id)).map((row) => row.node.id));
  if (isShown) visible.add(openId);
  return {
    ...next,
    sectionId,
    openId: isShown ? openId : null,
    minimized: expandedFor(rows, next.minimized, visible),
    opened: { from: "change", request: newRequest() },
  };
}

/** The boxes that a minimized heading or statement hides. */
export function hiddenIds(rows: Row[], minimized: ReadonlySet<string>): Set<string> {
  const hidden = new Set<string>();
  rows.forEach((row, index) => {
    if (!minimized.has(row.node.id)) return;
    for (const inner of rows.slice(index + 1, groupEnd(rows, index))) hidden.add(inner.node.id);
  });
  return hidden;
}

function expandedFor(rows: Row[], minimized: ReadonlySet<string>, visible: ReadonlySet<string>): ReadonlySet<string> {
  if (minimized.size === 0) return minimized;
  const result = new Set(minimized);
  const hidden = hiddenIds(rows, minimized);
  rows.forEach((row, index) => {
    if (visible.has(row.node.id) && hidden.has(row.node.id)) for (const ancestor of ancestors(rows, index)) result.delete(rows[ancestor]!.node.id);
  });
  return result.size === minimized.size ? minimized : result;
}
