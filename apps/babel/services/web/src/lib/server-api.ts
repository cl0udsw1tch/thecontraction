import "server-only";
import { folderListSchema, openedPaperSchema, paperListSchema } from "@thecontraction/babel-contracts";
import { loginProblemPath } from "@thecontraction/auth/web";
import { redirect } from "next/navigation";
import { authorization } from "./login";

/** Inside compose this is the service's name, not localhost. Read on every request, so an image works anywhere. */
export const babelApiUrl = () => process.env.BABEL_API_URL ?? "http://localhost:5101";

async function get(path: string): Promise<Response> {
  const response = await fetch(`${babelApiUrl()}/api${path}`, { cache: "no-store", headers: await authorization(), signal: AbortSignal.timeout(15_000) });
  // The proxy has already led whoever isn't logged in to the login, so logging in again wouldn't help
  if (response.status === 401) redirect(loginProblemPath("failed"));
  if (response.status === 403) redirect(loginProblemPath("not_allowed"));
  if (!response.ok && response.status !== 404) throw new Error(`babel-api answered ${response.status} to ${path}`);
  return response;
}

export async function getLibrary() {
  const [papers, folders] = await Promise.all([get("/papers"), get("/folders")]);
  return { ...paperListSchema.parse(await papers.json()), ...folderListSchema.parse(await folders.json()) };
}

/** Null when there is no such paper. */
export async function getPaper(id: string) {
  const response = await get(`/papers/${encodeURIComponent(id)}`);
  return response.status === 404 ? null : openedPaperSchema.parse(await response.json()).paper;
}
