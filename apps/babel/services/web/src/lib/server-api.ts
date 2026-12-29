import "server-only";
import { folderListSchema, openedPaperSchema, paperListSchema } from "@thecontraction/babel-contracts";

/** Inside compose this is the service's name, not localhost. Read on every request, so an image works anywhere. */
export const babelApiUrl = () => process.env.BABEL_API_URL ?? "http://localhost:5101";

async function get(path: string): Promise<Response> {
  const response = await fetch(`${babelApiUrl()}/api${path}`, { cache: "no-store", signal: AbortSignal.timeout(15_000) });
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
