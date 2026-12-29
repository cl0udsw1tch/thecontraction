import { labelPaper, numberPaper, type Block, type Paper, type Section } from "@thecontraction/paper-contracts";
import type { ImageUrl } from "@thecontraction/paper-reader";
import { createContext, useContext, useMemo, useReducer, type Dispatch } from "react";
import { toRows, type Row } from "../document/rows";
import { updateNode } from "../document/structure";
import { editorReducer, initialState, type EditorAction, type EditorState } from "./editor-state";

export type UploadImage = (file: File) => Promise<string>;

export interface Editor {
  state: EditorState;
  dispatch: Dispatch<EditorAction>;
  rows: Row[];
  /** "2.1", "3" by id. */
  numbers: ReadonlyMap<string, string>;
  /** "Section 2.1", "(3)" by id: what a reference reads as. */
  labels: ReadonlyMap<string, string>;
  imageUrl: ImageUrl;
  uploadImage: UploadImage | undefined;
  /** Changes one box in place. */
  edit: <Node extends Section | Block>(node: Node, field: string, changes: Partial<Node>, typing?: boolean) => void;
  /** Changes the paper's own title, authors or tags. */
  editPaper: (field: "title" | "authors" | "tags", changes: Partial<Paper>, typing?: boolean) => void;
}

export function useEditorState(initialPaper: Paper, imageUrl: ImageUrl, uploadImage: UploadImage | undefined): Editor {
  const [state, dispatch] = useReducer(editorReducer, initialPaper, initialState);
  const { paper } = state;
  const derived = useMemo(() => ({ rows: toRows(paper), numbers: numberPaper(paper), labels: labelPaper(paper) }), [paper]);
  const actions = useMemo(
    (): Pick<Editor, "edit" | "editPaper"> => ({
      edit: (node, field, changes, typing = false) =>
        dispatch({
          type: "edit",
          field: `${node.id} ${field}`,
          typing,
          time: Date.now(),
          update: (current) => updateNode(current, node.id, (latest) => (latest.type === node.type ? { ...latest, ...(changes as object) } : latest)),
        }),
      editPaper: (field, changes, typing = false) =>
        dispatch({ type: "edit", field, typing, time: Date.now(), update: (current) => ({ ...current, ...changes }) }),
    }),
    [],
  );
  return useMemo(() => ({ state, dispatch, ...derived, ...actions, imageUrl, uploadImage }), [state, derived, actions, imageUrl, uploadImage]);
}

export const EditorContext = createContext<Editor | null>(null);

/** Text fields also work outside an editor, where there is nothing to refer to. */
export const useOptionalEditor = () => useContext(EditorContext);

export function useEditor(): Editor {
  const editor = useContext(EditorContext);
  if (!editor) throw new Error("useEditor must be used inside PaperEditor");
  return editor;
}
