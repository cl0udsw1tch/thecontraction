import { isTextPath, sortFiles, type ProjectFile } from "./files";

export type EditorMode = "edit" | "read";

export interface ProjectState {
  files: ProjectFile[];
  activePath: string | null;
  entry: string | undefined;
  mode: EditorMode;
  /** Bumped when a different project is opened, so the code editor knows to reload its document. */
  openCount: number;
}

export type ProjectAction =
  | { type: "open"; files: ProjectFile[]; entry?: string | undefined; mode?: EditorMode | undefined; activePath?: string | undefined }
  | { type: "select"; path: string }
  | { type: "edit"; path: string; text: string }
  | { type: "create"; path: string }
  | { type: "remove"; path: string };

export const emptyProject: ProjectState = { files: [], activePath: null, entry: undefined, mode: "edit", openCount: 0 };

function firstTextPath(files: ProjectFile[], entry: string | undefined): string | null {
  if (entry && files.some((file) => file.path === entry && file.kind === "text")) return entry;
  return sortFiles(files).find((file) => file.kind === "text")?.path ?? null;
}

export function projectReducer(state: ProjectState, action: ProjectAction): ProjectState {
  switch (action.type) {
    case "open": {
      const files = sortFiles(action.files);
      const requested = action.activePath && files.some((file) => file.path === action.activePath && file.kind === "text");
      return {
        files,
        entry: action.entry,
        mode: action.mode ?? "edit",
        activePath: requested ? (action.activePath ?? null) : firstTextPath(files, action.entry),
        openCount: state.openCount + 1,
      };
    }
    case "select":
      return state.files.some((file) => file.path === action.path && file.kind === "text")
        ? { ...state, activePath: action.path }
        : state;
    case "edit":
      return {
        ...state,
        files: state.files.map((file) =>
          file.path === action.path && file.kind === "text" ? { ...file, text: action.text } : file,
        ),
      };
    case "create": {
      if (!isTextPath(action.path) || state.files.some((file) => file.path === action.path)) return state;
      return {
        ...state,
        files: sortFiles([...state.files, { path: action.path, kind: "text", text: "" }]),
        activePath: action.path,
        openCount: state.openCount + 1,
      };
    }
    case "remove": {
      const files = state.files.filter((file) => file.path !== action.path);
      const entry = state.entry === action.path ? undefined : state.entry;
      const activePath = state.activePath === action.path ? firstTextPath(files, entry) : state.activePath;
      return { ...state, files, entry, activePath, openCount: state.openCount + 1 };
    }
  }
}
