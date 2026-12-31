import { articleListSchema, articleSchema, sessionSchema, solutionListSchema, solutionSchema, writingListSchema, writingSchema } from "@thecontraction/journal-contracts";
import { redirect } from "next/navigation";
import { cache } from "react";
import { loginProblemPath } from "@thecontraction/auth/web";
import { authorization } from "./login";

export const journalApiUrl = () => process.env.JOURNAL_API_URL ?? "http://localhost:4001";

/** Null when there is no such thing. */
async function get(path: string, headers: Record<string, string> = {}): Promise<unknown> {
  const response = await fetch(`${journalApiUrl()}/api${path}`, { cache: "no-store", headers, signal: AbortSignal.timeout(15_000) });
  // The proxy has already led whoever isn't logged in to the login, so logging in again wouldn't help
  if (response.status === 401) redirect(loginProblemPath("failed"));
  if (response.status === 403) redirect(loginProblemPath("not_allowed"));
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`journal-api answered ${response.status} to ${path}`);
  return response.json();
}
/** As whoever is looking at the page. */
const getAsVisitor = async (path: string) => get(path, await authorization());

export const canWrite = cache(async () => {
  const headers = await authorization();
  return "authorization" in headers && sessionSchema.parse(await get("/session", headers)).canWrite;
});

export const getArticles = async () => articleListSchema.parse(await get("/articles")).articles;
export const getArticle = cache(async (slug: string) => articleSchema.nullable().parse(await get(`/articles/${encodeURIComponent(slug)}`)));

export const getSolutions = async () => solutionListSchema.parse(await get("/solutions")).solutions;
export const getSolution = cache(async (slug: string) => solutionSchema.nullable().parse(await get(`/solutions/${encodeURIComponent(slug)}`)));

// These lead to a page that says so when the visitor isn't the owner
export const getWriting = async () => writingListSchema.parse(await getAsVisitor("/writing")).articles;
export const getWritingOf = async (id: string) => writingSchema.nullable().parse(await getAsVisitor(`/writing/${encodeURIComponent(id)}`));
export async function mustBeOwner(): Promise<void> {
  if (!(await canWrite())) redirect(loginProblemPath("not_allowed"));
}
