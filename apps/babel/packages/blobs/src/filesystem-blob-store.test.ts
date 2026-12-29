import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FilesystemBlobStore, sha256Hex } from "./index.js";

let directory: string;
let store: FilesystemBlobStore;

beforeEach(async () => {
  directory = await mkdtemp(path.join(tmpdir(), "babel-blobs-"));
  store = new FilesystemBlobStore(directory);
});

afterEach(async () => {
  await rm(directory, { recursive: true, force: true });
});

describe("FilesystemBlobStore", () => {
  it("round-trips bytes under their sha-256", async () => {
    const content = Buffer.from("\\section{Intro}\nHello.");
    const stored = await store.put(content);
    expect(stored).toEqual({ sha256: sha256Hex(content), size: content.byteLength });
    expect(await store.get(stored.sha256)).toEqual(content);
    expect(await store.has(stored.sha256)).toBe(true);
  });

  it("stores identical content once", async () => {
    const first = await store.put(Buffer.from("same"));
    const second = await store.put(Buffer.from("same"));
    expect(second.sha256).toBe(first.sha256);
  });

  it("returns null for a missing blob", async () => {
    const missing = sha256Hex(Buffer.from("never stored"));
    expect(await store.get(missing)).toBeNull();
    expect(await store.has(missing)).toBe(false);
  });

  it("rejects a hash that could escape the root", async () => {
    await expect(store.get("../../etc/passwd")).rejects.toThrow("Not a sha-256 hash");
  });
});
