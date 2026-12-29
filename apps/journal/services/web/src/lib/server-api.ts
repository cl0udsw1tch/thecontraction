import { articleListSchema, articleSchema, sessionSchema, solutionListSchema, solutionSchema, writingListSchema, writingSchema } from "@thecontraction/journal-contracts";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";

export const journalApiUrl = () => process.env.JOURNAL_API_URL ?? "http://localhost:4001";

/** Null when there is no such thing. */
async function get(path: string, cookie = ""): Promise<unknown> {
  const response = await fetch(`${journalApiUrl()}/api${path}`, { cache: "no-store", headers: { cookie }, signal: AbortSignal.timeout(15_000) });
  if (response.status === 401) redirect("/login");
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`journal-api answered ${response.status} to ${path}`);
  return response.json();
}
/** As whoever is looking at the page. */
const getAsVisitor = async (path: string) => get(path, (await cookies()).toString());

export const isOwner = cache(async () => sessionSchema.parse(await getAsVisitor("/session")).isOwner);

export const getArticles = async () => articleListSchema.parse(await get("/articles")).articles;
export const getArticle = cache(async (slug: string) => articleSchema.nullable().parse(await get(`/articles/${encodeURIComponent(slug)}`)));

export const getSolutions = async () => solutionListSchema.parse(await get("/solutions")).solutions;
export const getSolution = cache(async (slug: string) => solutionSchema.nullable().parse(await get(`/solutions/${encodeURIComponent(slug)}`)));

// These lead to the login page when the visitor isn't the owner
export const getWriting = async () => writingListSchema.parse(await getAsVisitor("/writing")).articles;
export const getWritingOf = async (id: string) => writingSchema.nullable().parse(await getAsVisitor(`/writing/${encodeURIComponent(id)}`));
export async function mustBeOwner(): Promise<void> {
  if (!(await isOwner())) redirect("/login");
}
