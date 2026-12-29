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

  list(): Promise<Folder[]> {
    return this.database.folder.findMany({ select: FOLDER, orderBy: [{ name: "asc" }, { id: "asc" }] });
  }

  create(name: string, parentId: string | null): Promise<Folder> {
    return this.database.folder.create({ data: { name, parentId }, select: FOLDER }).catch(orNameTaken);
  }

  /** `check` gets every folder and may throw. Nothing else changes folders in the meantime. */
  change(id: string, change: { name: string; parentId: string | null }, check: (folders: Folder[]) => void): Promise<Folder> {
    return this.database
      .$transaction(async (transaction) => {
        await transaction.$executeRaw`LOCK TABLE "Folder" IN SHARE ROW EXCLUSIVE MODE`;
        check(await transaction.folder.findMany({ select: FOLDER }));
        return transaction.folder.update({ where: { id }, data: change, select: FOLDER });
      })
      .catch(orNameTaken);
  }

  /** Folders inside it move up to where it was, and its papers are then in no folder. False when there is no such folder. */
  delete(id: string): Promise<boolean> {
    return this.database
      .$transaction(async (transaction) => {
        await transaction.$executeRaw`LOCK TABLE "Folder" IN SHARE ROW EXCLUSIVE MODE`;
        const folder = await transaction.folder.findUnique({ where: { id } });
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
