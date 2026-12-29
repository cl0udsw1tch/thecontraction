import type { Folder } from "@thecontraction/babel-contracts";

export interface FolderRow extends Folder {
  /** 0 at the top. */
  depth: number;
  /** "Probability / Time series" */
  path: string;
}

/** Every folder in the order of the sidebar, each followed by the ones inside it. */
export function folderRows(folders: Folder[], parentId: string | null = null, above: FolderRow | null = null): FolderRow[] {
  return folders
    .filter((folder) => folder.parentId === parentId)
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((folder) => {
      const row = { ...folder, depth: above ? above.depth + 1 : 0, path: above ? `${above.path} / ${folder.name}` : folder.name };
      return [row, ...folderRows(folders, folder.id, row)];
    });
}

/** The folder and all folders inside it, at any depth. */
export function withFoldersInside(folders: Folder[], id: string): Set<string> {
  return new Set([id, ...folders.filter((folder) => folder.parentId === id).flatMap((folder) => [...withFoldersInside(folders, folder.id)])]);
}
