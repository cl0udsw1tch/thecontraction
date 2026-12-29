import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CreateBucketCommand, S3Client } from "@aws-sdk/client-s3";
import { describe, expect, it } from "vitest";
import { LocalFileStore, S3FileStore, createFileStore, type FileStore } from "./file-store.js";

// A stand-in for S3: `docker run --rm -p 5555:5000 motoserver/moto`, then http://localhost:5555 (with any AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY)
const s3Endpoint = process.env.PAPER_EDITOR_TEST_S3_ENDPOINT;

const local = async () => {
  const folder = await mkdtemp(join(tmpdir(), "file-store-"));
  return { store: new LocalFileStore(folder), folder, remove: () => rm(folder, { recursive: true }) };
};
const s3 = async () => {
  const client = new S3Client({ endpoint: s3Endpoint!, forcePathStyle: true, region: "us-east-1" });
  const bucket = `test-${crypto.randomUUID()}`;
  await client.send(new CreateBucketCommand({ Bucket: bucket }));
  return { store: new S3FileStore(bucket, client), remove: async () => {} };
};

describe.each([
  { name: "a local folder", open: local, skip: false },
  { name: "S3", open: s3, skip: s3Endpoint === undefined },
])("$name", ({ open, skip }) => {
  const withStore = (test: (store: FileStore) => Promise<void>) => async () => {
    const { store, remove } = await open();
    await test(store).finally(remove);
  };

  it.skipIf(skip)("gives back what was put, and null for what wasn't", withStore(async (store) => {
    const content = new Uint8Array([137, 0, 255]);
    await store.put("a/plot.png", content, "image/png");
    await store.put("a/plot.png", content, "image/png");
    expect(await store.get("a/plot.png")).toEqual(content);
    expect(await store.get("a/other.png")).toBeNull();
  }));

  it.skipIf(skip)("deletes one folder and no other", withStore(async (store) => {
    for (const key of ["a/1", "a/2", "ab/1"]) await store.put(key, new Uint8Array([1]), "image/png");
    await store.deleteFolder("a");
    await store.deleteFolder("never-there");
    expect(await Promise.all(["a/1", "a/2", "ab/1"].map((key) => store.get(key)))).toEqual([null, null, new Uint8Array([1])]);
  }));
});

it("leaves nothing unfinished behind", async () => {
  const { store, folder, remove } = await local();
  await Promise.all(Array.from({ length: 5 }, () => store.put("a/1", new Uint8Array([1]))));
  expect(await readdir(join(folder, "a"))).toEqual(["1"]);
  await remove();
});

it("tells a bucket from a folder", () => {
  expect(createFileStore("s3://tc-paper-editor-images")).toBeInstanceOf(S3FileStore);
  expect(createFileStore("data/images")).toBeInstanceOf(LocalFileStore);
  expect(() => createFileStore("s3://bucket/folder")).toThrow();
});
