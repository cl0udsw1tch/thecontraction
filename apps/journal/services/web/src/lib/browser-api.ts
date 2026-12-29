import {
  articleListSchema,
  createdArticleSchema,
  openedPaperSchema,
  savedPaperSchema,
  solutionSchema,
  uploadedImageSchema,
  type ArticleDetails,
  type CreateArticle,
  type SolutionInput,
} from "@thecontraction/journal-contracts";
import type { Paper } from "@thecontraction/paper-contracts";

/** An answer other than success. Its message can be shown. */
export class CallFailed extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(MESSAGES[code] ?? "Something went wrong. Try again.");
  }
}

const NOT_RUNNING = "The site can't be reached right now. Try again.";
const MESSAGES: Record<string, string> = {
  not_found: "This no longer exists.",
  invalid_request: "Something filled in here can't be used. Check it and try again.",
  not_logged_in: "You are logged out. Log in again in another tab, then try again here.",
  wrong_password: "That isn't the password.",
  too_many_attempts: "Too many wrong passwords. Wait a minute, then try again.",
  no_password_set: "No password has been set yet: run npm run set-password -w journal-api.",
  article_is_published: "Take the article down before deleting it.",
  too_large: "This is too large: the limit is 10 MB.",
  unsupported_image: "This kind of image can't be used.",
  empty_image: "This image is empty.",
  journal_api_unavailable: NOT_RUNNING,
  paper_editor_unavailable: "The app that keeps the articles can't be reached right now. Is it running? Try again.",
};

async function call(path: string, options: RequestInit = {}): Promise<Response> {
  const response = await fetch(`/api${path}`, options).catch((error: unknown) => {
    if (options.signal?.aborted) throw error;
    throw new CallFailed(0, "journal_api_unavailable");
  });
  if (response.ok) return response;
  const body: unknown = await response.json().catch(() => null);
  throw new CallFailed(response.status, typeof body === "object" && body !== null && "error" in body ? String(body.error) : "");
}
const json = (method: string, body: unknown): RequestInit => ({ method, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

export const logIn = (password: string) => call("/session", json("POST", { password }));
export const logOut = () => call("/session", { method: "DELETE" });

export const searchArticles = async (query: string, signal: AbortSignal) =>
  articleListSchema.parse(await (await call(`/articles?${new URLSearchParams({ q: query })}`, { signal })).json()).articles;

export const createArticle = async (article: CreateArticle) => createdArticleSchema.parse(await (await call("/writing", json("POST", article))).json()).id;
export const changeDetails = (id: string, details: ArticleDetails) => call(`/writing/${id}`, json("PATCH", details));
export const publishArticle = (id: string) => call(`/writing/${id}/published`, { method: "PUT" });
export const takeDownArticle = (id: string) => call(`/writing/${id}/published`, { method: "DELETE" });
export const deleteArticle = (id: string) => call(`/writing/${id}`, { method: "DELETE" });

export const openPaper = async (id: string) => openedPaperSchema.parse(await (await call(`/writing/${id}/paper`, { cache: "no-store" })).json());
/** Gives back the new revision. */
export const savePaper = async (id: string, revision: number, paper: Paper) =>
  savedPaperSchema.parse(await (await call(`/writing/${id}/paper`, json("PUT", { revision, paper }))).json()).revision;
export const draftImageUrl = (id: string, file: string) => `/api/writing/${id}/images/${encodeURIComponent(file)}`;
export const uploadImage = async (id: string, image: File) => {
  const query = new URLSearchParams({ name: image.name });
  const response = await call(`/writing/${id}/images?${query}`, { method: "POST", headers: { "content-type": image.type }, body: image });
  return uploadedImageSchema.parse(await response.json()).file;
};

export const createSolution = async (solution: SolutionInput) => solutionSchema.parse(await (await call("/solutions", json("POST", solution))).json());
export const changeSolution = async (id: string, solution: SolutionInput) => solutionSchema.parse(await (await call(`/solutions/${id}`, json("PUT", solution))).json());
export const deleteSolution = (id: string) => call(`/solutions/${id}`, { method: "DELETE" });
