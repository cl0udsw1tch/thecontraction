import { createHash } from "node:crypto";
import type { FileStore } from "@thecontraction/file-store";
import { notFound } from "../../errors.js";
import type { ImagesRepository } from "./images-repository.js";

export const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
  "image/svg+xml": "svg",
};

/** "Figure 1 (final).PNG" becomes "figure-1-final-3f2a9c81d0e4.png". The same image under the same name is one image. */
export function imageName(original: string, mime: string, content: Uint8Array): string {
  const stem = original
    .replace(/\.[^.]*$/, "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 60)
    .replace(/^-|-$/g, "");
  const hash = createHash("sha256").update(content).digest("hex").slice(0, 12);
  return `${stem || "image"}-${hash}.${IMAGE_EXTENSIONS[mime]}`;
}

export class ImagesService {
  constructor(
    private readonly images: ImagesRepository,
    private readonly files: FileStore,
  ) {}

  /** `file` is what the figure keeps. */
  async add(paperId: string, original: string, mime: string, content: Uint8Array<ArrayBuffer>): Promise<{ file: string }> {
    const file = imageName(original, mime, content);
    if (!(await this.images.hasPaper(paperId))) throw notFound();
    // The file first: a row always has its file
    await this.files.put(`${paperId}/${file}`, content, mime);
    if (!(await this.images.add({ paperId, name: file, mime }))) {
      // The paper was deleted in the meantime
      await this.deleteFiles(paperId);
      throw notFound();
    }
    return { file };
  }

  async get(paperId: string, name: string) {
    const image = await this.images.find(paperId, name);
    if (!image) throw notFound();
    const content = await this.files.get(`${paperId}/${name}`);
    if (!content) throw new Error(`The file of image ${paperId}/${name} is missing`);
    return { mime: image.mime, content };
  }

  /** For a paper that has just been deleted: its rows are gone already. */
  deleteFiles(paperId: string): Promise<void> {
    return this.files.deleteFolder(paperId);
  }
}
