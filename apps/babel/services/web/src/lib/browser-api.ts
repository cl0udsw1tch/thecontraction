import {
  createdPaperSchema,
  openedPaperSchema,
  savedPaperSchema,
  searchResultsSchema,
  uploadedImageSchema,
  type ChangeFolder,
  type ChangePaper,
  type CreateFolder,
  type CreatePaper,
} from "@thecontraction/babel-contracts";
import type { Paper } from "@thecontraction/paper-contracts";
import { imageUrl } from "./image-url";

/** An answer other than success. Its message can be shown. */
export class CallFailed extends Error {
  constructor(readonly status: number, code: string) {
    super(MESSAGES[code] ?? "Something went wrong. Try again.");
  }
}

const NOT_RUNNING = "Babel can't be reached right now. Is it running? Try again.";
const MESSAGES: Record<string, string> = {
  not_logged_in: "You are logged out. Log in again in another tab, then try again here.",
  not_allowed: "This account can't open Babel.",
  login_unavailable: "Your login can't be checked right now. Try again.",
  not_found: "This paper no longer exists.",
  folder_not_found: "This folder no longer exists.",
  folder_name_taken: "There is already a folder with that name there.",
  folder_inside_itself: "A folder can't go inside itself.",
  too_large: "This is too large: the limit is 10 MB.",
  unsupported_image: "This kind of image can't be used.",
  empty_image: "This image is empty.",
  babel_api_unavailable: NOT_RUNNING,
  paper_editor_unavailable: "The paper editor can't be reached right now. Is it running? Try again.",
};

async function call(path: string, options: RequestInit = {}): Promise<Response> {
  const response = await fetch(`/api${path}`, options).catch((error: unknown) => {
    if (options.signal?.aborted) throw error;
    throw new CallFailed(0, "babel_api_unavailable");
  });
  if (response.ok) return response;
  const body: unknown = await response.json().catch(() => null);
  const code = typeof body === "object" && body !== null && "error" in body ? String(body.error) : "";
  throw new CallFailed(response.status, code);
}
const json = (method: string, body: unknown): RequestInit => ({ method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

export const createFolder = (folder: CreateFolder) => call("/folders", json("POST", folder));
export const changeFolder = (id: string, change: ChangeFolder) => call(`/folders/${id}`, json("PATCH", change));
export const deleteFolder = (id: string) => call(`/folders/${id}`, { method: "DELETE" });

export const createPaper = async (paper: CreatePaper) => createdPaperSchema.parse(await (await call("/papers", json("POST", paper))).json()).id;
export const changePaper = (id: string, change: ChangePaper) => call(`/papers/${id}`, json("PATCH", change));
export const deletePaper = (id: string) => call(`/papers/${id}`, { method: "DELETE" });

export const searchPapers = async (query: string, signal: AbortSignal) =>
  searchResultsSchema.parse(await (await call(`/papers/search?${new URLSearchParams({ q: query })}`, { signal })).json()).results;

export const openPaper = async (id: string) => openedPaperSchema.parse(await (await call(`/papers/${id}`, { cache: "no-store" })).json());
/** Gives back the new revision. */
export const savePaper = async (id: string, revision: number, paper: Paper) =>
  savedPaperSchema.parse(await (await call(`/papers/${id}`, json("PUT", { revision, paper }))).json()).revision;

export { imageUrl };
export const uploadImage = async (id: string, image: File) => {
  const query = new URLSearchParams({ name: image.name });
  const response = await call(`/papers/${id}/images?${query}`, { method: "POST", headers: { "content-type": image.type }, body: image });
  return uploadedImageSchema.parse(await response.json()).file;
};
