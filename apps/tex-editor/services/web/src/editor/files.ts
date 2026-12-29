/** Files of a project as the editor holds them. Text files are editable; everything else is carried along untouched. */
export type ProjectFile =
  | { path: string; kind: "text"; text: string }
  | { path: string; kind: "binary"; contentBase64: string };

export interface WireFile {
  path: string;
  contentBase64: string;
}

const TEXT_EXTENSIONS = [".tex", ".sty", ".cls", ".bst", ".bib", ".md", ".txt", ".json", ".csv"];

export function isTextPath(path: string): boolean {
  const lower = path.toLowerCase();
  return TEXT_EXTENSIONS.some((extension) => lower.endsWith(extension));
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

export function base64ToBytes(base64: string): Uint8Array {
  return Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
}

export function textToBase64(text: string): string {
  return bytesToBase64(new TextEncoder().encode(text));
}

export function base64ToText(base64: string): string {
  return new TextDecoder().decode(base64ToBytes(base64));
}

export function fromWireFile(file: WireFile): ProjectFile {
  return isTextPath(file.path)
    ? { path: file.path, kind: "text", text: base64ToText(file.contentBase64) }
    : { path: file.path, kind: "binary", contentBase64: file.contentBase64 };
}

export function toWireFile(file: ProjectFile): WireFile {
  return file.kind === "text"
    ? { path: file.path, contentBase64: textToBase64(file.text) }
    : { path: file.path, contentBase64: file.contentBase64 };
}

export function sortFiles(files: ProjectFile[]): ProjectFile[] {
  return [...files].sort((a, b) => a.path.localeCompare(b.path));
}

/** Returns why `path` can't be used for a new file, or null when it can. */
export function validateNewPath(path: string, existing: ProjectFile[]): string | null {
  if (path.trim() === "") return "Enter a file name.";
  if (path.startsWith("/") || path.includes("\\")) return "Use a relative path with '/' separators.";
  if (path.split("/").some((part) => part === "" || part === "." || part === "..")) {
    return "A path can't contain '.', '..' or empty parts.";
  }
  if (!isTextPath(path)) return "Only text files can be created here (.tex, .bib, .md, ...).";
  if (existing.some((file) => file.path === path)) return "A file with this name already exists.";
  return null;
}
