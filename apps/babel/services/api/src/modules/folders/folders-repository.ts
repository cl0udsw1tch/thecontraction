import type { Folder } from "@thecontraction/babel-contracts";
import { Prisma, type PrismaClient } from "@thecontraction/babel-db";

const FOLDER = { id: true, name: true, parentId: true } as const;

/** There is already a folder with that name in the same place. */
export class NameTaken extends Error {}

const orNameTaken = (error: unknown): never => {
  throw error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002" ? new NameTaken() : error;
};

export class FoldersRepository {
  constructor(private readonly database: PrismaClient) {}

  list(owner: string): Promise<Folder[]> {
    return this.database.folder.findMany({ where: { owner }, select: FOLDER, orderBy: [{ name: "asc" }, { id: "asc" }] });
  }

  create(owner: string, name: string, parentId: string | null): Promise<Folder> {
    return this.database.folder.create({ data: { owner, name, parentId }, select: FOLDER }).catch(orNameTaken);
  }

  /** `check` gets every folder of the owner and may throw: it must when `id` isn't one of them. Nothing else changes folders in the meantime. */
  change(owner: string, id: string, change: { name: string; parentId: string | null }, check: (folders: Folder[]) => void): Promise<Folder> {
    return this.database
      .$transaction(async (transaction) => {
        await transaction.$executeRaw`LOCK TABLE "Folder" IN SHARE ROW EXCLUSIVE MODE`;
        check(await transaction.folder.findMany({ where: { owner }, select: FOLDER }));
        return transaction.folder.update({ where: { id }, data: change, select: FOLDER });
      })
      .catch(orNameTaken);
  }

  /** Folders inside it move up to where it was, and its papers are then in no folder. False when the owner has no such folder. */
  delete(owner: string, id: string): Promise<boolean> {
    return this.database
      .$transaction(async (transaction) => {
        await transaction.$executeRaw`LOCK TABLE "Folder" IN SHARE ROW EXCLUSIVE MODE`;
        const folder = await transaction.folder.findUnique({ where: { id, owner } });
        if (!folder) return false;
        // Out of the way, in case a folder inside it has the same name
        await transaction.folder.update({ where: { id }, data: { name: id } });
        await transaction.folder.updateMany({ where: { parentId: id }, data: { parentId: folder.parentId } });
        await transaction.folder.delete({ where: { id } });
        return true;
      })
      .catch(orNameTaken);
  }
}
