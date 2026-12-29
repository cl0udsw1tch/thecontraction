import { createHash } from "node:crypto";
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
  constructor(private readonly images: ImagesRepository) {}

  /** `file` is what the figure keeps. */
  async add(paperId: string, original: string, mime: string, content: Uint8Array<ArrayBuffer>): Promise<{ file: string }> {
    const file = imageName(original, mime, content);
    if (!(await this.images.add({ paperId, name: file, mime, content }))) throw notFound();
    return { file };
  }

  async get(paperId: string, name: string) {
    const image = await this.images.find(paperId, name);
    if (!image) throw notFound();
    return image;
  }
}
