import type { ChangeFolder, CreateFolder, Folder } from "@thecontraction/babel-contracts";
import { ApiError, notFound } from "../../errors.js";
import { NameTaken, type FoldersRepository } from "./folders-repository.js";

const noSuchFolder = () => notFound("folder_not_found");
const orConflict = (error: unknown): never => {
  throw error instanceof NameTaken ? new ApiError(409, "folder_name_taken") : error;
};

/** Every call is for one user, and only finds their folders. */
export class FoldersService {
  constructor(private readonly folders: FoldersRepository) {}

  list(owner: string) {
    return this.folders.list(owner);
  }

  async create(owner: string, { name, parentId }: CreateFolder): Promise<Folder> {
    if (parentId !== null) await this.mustExist(owner, parentId);
    return this.folders.create(owner, name, parentId).catch(orConflict);
  }

  async findOrCreateAtTop(owner: string, name: string): Promise<Folder> {
    const found = (await this.folders.list(owner)).find((folder) => folder.parentId === null && folder.name === name);
    return found ?? this.create(owner, { name, parentId: null });
  }

  change(owner: string, id: string, change: ChangeFolder): Promise<Folder> {
    return this.folders
      .change(owner, id, change, (folders) => {
        const byId = new Map(folders.map((folder) => [folder.id, folder]));
        if (!byId.has(id) || (change.parentId !== null && !byId.has(change.parentId))) throw noSuchFolder();
        for (let above = change.parentId; above !== null; above = byId.get(above)?.parentId ?? null) {
          if (above === id) throw new ApiError(400, "folder_inside_itself");
        }
      })
      .catch(orConflict);
  }

  async delete(owner: string, id: string): Promise<void> {
    if (!(await this.folders.delete(owner, id).catch(orConflict))) throw noSuchFolder();
  }

  async mustExist(owner: string, id: string): Promise<void> {
    if (!(await this.folders.list(owner)).some((folder) => folder.id === id)) throw noSuchFolder();
  }
}
