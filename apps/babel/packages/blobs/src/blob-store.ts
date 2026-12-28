import { createHash } from "node:crypto";

export interface StoredBlob {
  /** Lowercase hex sha-256 of the content; this is the blob's identity. */
  sha256: string;
  size: number;
}

/**
 * Immutable, content-addressed file storage. Putting the same bytes twice stores them once.
 * Implementations: `FilesystemBlobStore` (local); an S3 one can be added without callers changing.
 */
export interface BlobStore {
  put(content: Uint8Array): Promise<StoredBlob>;
  /** Returns null when no blob has this hash. */
  get(sha256: string): Promise<Buffer | null>;
  has(sha256: string): Promise<boolean>;
}

export function sha256Hex(content: Uint8Array): string {
  return createHash("sha256").update(content).digest("hex");
}
