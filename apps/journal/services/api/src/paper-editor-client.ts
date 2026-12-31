import { inlineSchema, paperSchema, type Paper } from "@thecontraction/paper-contracts";
import { z } from "zod";
import { ApiError, notFound } from "./errors.js";

/** Journal's own copy of the part of paper-editor-api's protocol it uses (see apps/paper-editor/README.md). */
const listSchema = z.object({
  papers: z.array(
    z.object({
      id: z.uuid(),
      revision: z.int(),
      publishedRevision: z.int().nullable(),
      title: z.array(inlineSchema),
      authors: z.array(z.string()),
      tags: z.array(z.string()),
      createdAt: z.string(),
      updatedAt: z.string(),
    }),
  ),
});
export type ListedPaper = z.infer<typeof listSchema>["papers"][number];
const paperAnswer = z.object({ revision: z.int(), paper: paperSchema });
const createdAnswer = z.object({ id: z.uuid() });

/** The name under which a paper lists journal among the apps that show it. */
export const JOURNAL = "journal";

export interface Forwarded {
  status: number;
  headers: Record<string, string>;
  body: Buffer;
}
const FORWARDED_HEADERS = ["content-type", "cache-control", "content-security-policy", "x-content-type-options"];

export class PaperEditorClient {
  constructor(
    private readonly baseUrl: string,
    private readonly timeoutMs = 30_000,
  ) {}

  /** Never throws. */
  async isHealthy(): Promise<boolean> {
    return fetch(`${this.baseUrl}/health`, { signal: AbortSignal.timeout(2_000) }).then(
      (response) => response.ok,
      () => false,
    );
  }

  async list(owner: string): Promise<ListedPaper[]> {
    return listSchema.parse(await this.json(`/papers?${new URLSearchParams({ app: JOURNAL, owner })}`)).papers;
  }

  async get(id: string) {
    return paperAnswer.parse(await this.json(`/papers/${id}`));
  }

  /** The version readers see. */
  async getPublished(id: string) {
    return paperAnswer.parse(await this.json(`/papers/${id}/published`));
  }

  /** Answers 409 when the paper was saved again after `revision`. */
  async publish(id: string, revision: number): Promise<void> {
    await this.json(`/papers/${id}/published`, "PUT", { revision });
  }

  async create(owner: string, paper: Paper): Promise<string> {
    return createdAnswer.parse(await this.json("/papers", "POST", { owner, apps: [JOURNAL], paper })).id;
  }

  async delete(id: string): Promise<void> {
    await this.answer(`/papers/${id}`, { method: "DELETE" });
  }

  /** Passes a request on as it is and gives back the answer, whatever it is. */
  async forward(path: string, method = "GET", contentType?: string, body?: Uint8Array<ArrayBuffer>): Promise<Forwarded> {
    const response = await this.fetch(path, { method, ...(contentType && { headers: { "content-type": contentType } }), ...(body && { body }) });
    const headers = FORWARDED_HEADERS.flatMap((name) => {
      const value = response.headers.get(name);
      return value === null ? [] : [[name, value]];
    });
    return { status: response.status, headers: Object.fromEntries(headers), body: Buffer.from(await response.arrayBuffer()) };
  }

  private async json(path: string, method = "GET", body?: unknown): Promise<unknown> {
    const response = await this.answer(path, { method, ...(body !== undefined && { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }) });
    return response.json();
  }

  private async answer(path: string, options: RequestInit): Promise<Response> {
    const response = await this.fetch(path, options);
    if (response.status === 404) throw notFound();
    if (response.status === 409) throw new ApiError(409, "revision_conflict");
    if (!response.ok) throw new Error(`paper-editor-api answered ${response.status} to ${options.method ?? "GET"} ${path}`);
    return response;
  }

  private async fetch(path: string, options: RequestInit): Promise<Response> {
    try {
      return await fetch(this.baseUrl + path, { ...options, signal: AbortSignal.timeout(this.timeoutMs) });
    } catch (error) {
      console.error(error);
      throw new ApiError(502, "paper_editor_unavailable");
    }
  }
}
