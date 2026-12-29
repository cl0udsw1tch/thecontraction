import type { ChangePaper, CreatePaper, PaperListing } from "@thecontraction/babel-contracts";
import { SCHEMA_VERSION, type Paper } from "@thecontraction/paper-contracts";
import type { PaperEditorClient } from "../../paper-editor-client.js";
import type { FoldersService } from "../folders/folders-service.js";
import type { PapersRepository } from "./papers-repository.js";

/** The name under which a paper lists babel among the apps that show it. */
export const BABEL = "babel";

export class PapersService {
  constructor(
    private readonly paperEditor: PaperEditorClient,
    private readonly papers: PapersRepository,
    private readonly folders: FoldersService,
  ) {}

  async list(): Promise<PaperListing[]> {
    const [papers, folders] = await Promise.all([this.paperEditor.list(BABEL), this.papers.folders()]);
    return papers.map(({ id, title, authors, tags, createdAt, updatedAt }) => ({
      id,
      title,
      authors,
      tags,
      folderId: folders.get(id) ?? null,
      createdAt,
      updatedAt,
    }));
  }

  async create({ title, authors, tags, folder }: CreatePaper): Promise<{ id: string }> {
    // The folder comes first, so that a wrong one leaves no paper behind
    let folderId: string | null = null;
    if (folder && "name" in folder) folderId = (await this.folders.findOrCreateAtTop(folder.name)).id;
    else if (folder) {
      await this.folders.mustExist(folder.id);
      folderId = folder.id;
    }
    const id = await this.paperEditor.create([BABEL], newPaper(title, authors, tags));
    if (folderId !== null) await this.papers.setFolder(id, folderId);
    return { id };
  }

  async change(id: string, { folderId }: ChangePaper): Promise<void> {
    if (folderId !== null) await this.folders.mustExist(folderId);
    await this.paperEditor.get(id); // answers 404 when there is no such paper
    await this.papers.setFolder(id, folderId);
  }

  async delete(id: string): Promise<void> {
    await this.paperEditor.delete(id);
    await this.papers.setFolder(id, null);
  }
}

/** Ids only have to be unique within a paper, so every new paper can start with the same ones. */
const newPaper = (title: string, authors: string[], tags: string[]): Paper => ({
  id: "paper",
  tags,
  schemaVersion: SCHEMA_VERSION,
  title: title === "" ? [] : [{ type: "text", text: title }],
  authors,
  blocks: [],
  sections: [{ id: "section-1", tags: [], type: "section", title: [], numbered: true, blocks: [], sections: [] }],
});
