import type { Database } from "../../database.js";
import { Prisma } from "../../generated/client.js";

interface NewImage {
  paperId: string;
  name: string;
  mime: string;
  content: Uint8Array<ArrayBuffer>;
}

const FOREIGN_KEY_FAILED = "P2003";

export class ImagesRepository {
  constructor(private readonly database: Database) {}

  /** False when there is no such paper. An image that is already there is left as it is. */
  async add(image: NewImage): Promise<boolean> {
    try {
      await this.database.image.createMany({ data: [image], skipDuplicates: true });
      return true;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === FOREIGN_KEY_FAILED) return false;
      throw error;
    }
  }

  find(paperId: string, name: string) {
    return this.database.image.findUnique({ where: { paperId_name: { paperId, name } }, select: { mime: true, content: true } });
  }
}
