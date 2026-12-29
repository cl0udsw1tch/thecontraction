import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { sha256Hex, type BlobStore, type StoredBlob } from "./blob-store.js";

const SHA256_PATTERN = /^[0-9a-f]{64}$/;

/** Stores blobs as files under `rootDir/ab/cd/<sha256>`. Writes are atomic (temp file, then rename). */
export class FilesystemBlobStore implements BlobStore {
  constructor(private readonly rootDir: string) {}

  async put(content: Uint8Array): Promise<StoredBlob> {
    const sha256 = sha256Hex(content);
    const target = this.pathFor(sha256);
    if (!(await this.has(sha256))) {
      await mkdir(path.dirname(target), { recursive: true });
      const temporary = `${target}.${randomUUID()}.tmp`;
      await writeFile(temporary, content);
      await rename(temporary, target);
    }
    return { sha256, size: content.byteLength };
  }

  async get(sha256: string): Promise<Buffer | null> {
    try {
      return await readFile(this.pathFor(sha256));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }

  async has(sha256: string): Promise<boolean> {
    try {
      return (await stat(this.pathFor(sha256))).isFile();
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
      throw error;
    }
  }

  private pathFor(sha256: string): string {
    if (!SHA256_PATTERN.test(sha256)) throw new Error(`Not a sha-256 hash: ${sha256}`);
    return path.join(this.rootDir, sha256.slice(0, 2), sha256.slice(2, 4), sha256);
  }
}
