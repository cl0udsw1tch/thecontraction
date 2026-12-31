import { paperSchema, type Inline, type Paper } from "@thecontraction/paper-contracts";
import { SaveConflict } from "../src/index";

export interface PaperListing {
  id: string;
  title: Inline[];
  apps: string[];
  updatedAt: string;
}

async function call(path: string, options: RequestInit = {}): Promise<Response> {
  const response = await fetch(`/api${path}`, options);
  if (response.status === 409) throw new SaveConflict();
  if (!response.ok) throw new Error(response.status === 413 ? "The file is too large" : `paper-editor-api answered ${response.status}`);
  return response;
}
const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});

export const listPapers = async (): Promise<PaperListing[]> => (await (await call("/papers")).json()).papers;

/** Nobody logs in here, so what this page makes belongs to no user of an app. */
const DEV_OWNER = "dev";
export const createPaper = async (apps: string[]): Promise<string> => (await (await call("/papers", json("POST", { owner: DEV_OWNER, apps }))).json()).id;

export async function openPaper(id: string): Promise<{ revision: number; paper: Paper }> {
  const { revision, paper } = await (await call(`/papers/${id}`)).json();
  return { revision, paper: paperSchema.parse(paper) };
}

/** Gives back the new revision. */
export const savePaper = async (id: string, revision: number, paper: Paper): Promise<number> =>
  (await (await call(`/papers/${id}`, json("PUT", { revision, paper }))).json()).revision;

export const setApps = (id: string, apps: string[]) => call(`/papers/${id}`, json("PATCH", { apps }));
export const deletePaper = (id: string) => call(`/papers/${id}`, { method: "DELETE" });

export const imageUrl = (id: string, file: string) => `/api/papers/${id}/images/${encodeURIComponent(file)}`;

export async function uploadImage(id: string, image: File): Promise<string> {
  const query = new URLSearchParams({ name: image.name });
  return (await (await call(`/papers/${id}/images?${query}`, { method: "POST", headers: { "content-type": image.type }, body: image })).json()).file;
}
