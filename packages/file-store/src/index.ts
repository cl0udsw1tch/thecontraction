import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { DeleteObjectsCommand, GetObjectCommand, NoSuchKey, PutObjectCommand, S3Client, paginateListObjectsV2 } from "@aws-sdk/client-s3";

/** Files written once and read whole, by key (`folder/name`). Keys are made by the app that uses this, never taken from a request. */
export interface FileStore {
  put(key: string, content: Uint8Array, mime: string): Promise<void>;
  /** Null when there is no such file. */
  get(key: string): Promise<Uint8Array<ArrayBuffer> | null>;
  deleteFolder(folder: string): Promise<void>;
}

/** `s3://bucket` is a bucket; anything else is a folder on this machine. */
export function createFileStore(location: string): FileStore {
  const bucket = /^s3:\/\/([^/]+)\/?$/.exec(location)?.[1];
  if (bucket !== undefined) return new S3FileStore(bucket, new S3Client({}));
  if (location.includes("://")) throw new Error(`Not a folder or an s3://bucket address: ${location}`);
  return new LocalFileStore(location);
}

export class LocalFileStore implements FileStore {
  private readonly root: string;

  constructor(root: string) {
    this.root = resolve(root);
  }

  async put(key: string, content: Uint8Array) {
    const path = join(this.root, key);
    await mkdir(dirname(path), { recursive: true });
    // Renamed into place, so a file is never there half written
    const unfinished = `${path}.${randomUUID()}.tmp`;
    await writeFile(unfinished, content);
    await rename(unfinished, path);
  }

  async get(key: string) {
    try {
      return new Uint8Array(await readFile(join(this.root, key)));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }

  async deleteFolder(folder: string) {
    await rm(join(this.root, folder), { recursive: true, force: true });
  }
}

/** The region and the credentials come from the environment, the way the AWS SDK finds them. */
export class S3FileStore implements FileStore {
  constructor(
    private readonly bucket: string,
    private readonly client: S3Client,
  ) {}

  async put(key: string, content: Uint8Array, mime: string) {
    await this.client.send(new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: content, ContentType: mime }));
  }

  async get(key: string) {
    try {
      const { Body } = await this.client.send(new GetObjectCommand({ Bucket: this.bucket, Key: key }));
      return new Uint8Array(await Body!.transformToByteArray());
    } catch (error) {
      if (error instanceof NoSuchKey) return null;
      throw error;
    }
  }

  async deleteFolder(folder: string) {
    for await (const { Contents = [] } of paginateListObjectsV2({ client: this.client }, { Bucket: this.bucket, Prefix: `${folder}/` })) {
      if (Contents.length === 0) continue;
      const { Errors = [] } = await this.client.send(
        new DeleteObjectsCommand({ Bucket: this.bucket, Delete: { Objects: Contents.map(({ Key }) => ({ Key: Key! })), Quiet: true } }),
      );
      if (Errors.length > 0) throw new Error(`${Errors.length} files in ${folder} were not deleted: ${Errors[0]!.Code}`);
    }
  }
}
