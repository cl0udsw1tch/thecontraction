import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { Paper } from "@thecontraction/paper-contracts";

/** The part of paper-editor-api that journal uses, in memory. For tests. */
export async function startPaperApi() {
  const papers = new Map<string, { owner: string; revision: number; apps: string[]; paper: Paper; updatedAt: string; published?: { revision: number; paper: Paper } }>();
  const images = new Map<string, Buffer>();
  const server: Server = createServer(async (request, response) => {
    const url = new URL(request.url!, "http://paper-api");
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(chunk as Buffer);
    const body = Buffer.concat(chunks);
    const answer = (status: number, value?: unknown) => {
      response.writeHead(status, { "content-type": "application/json" }).end(value === undefined ? undefined : JSON.stringify(value));
    };
    const [, , id = "", kind, file = ""] = url.pathname.split("/");
    if (url.pathname === "/health") return answer(200, {});
    if (id === "" && request.method === "GET") {
      const app = url.searchParams.get("app")!;
      const listed = [...papers].filter(([, { apps, owner }]) => apps.includes(app) && owner === url.searchParams.get("owner"));
      return answer(200, { papers: listed.map(([key, { paper, revision, updatedAt, published }]) => ({ id: key, revision, publishedRevision: published?.revision ?? null, title: paper.title, authors: paper.authors, tags: paper.tags, createdAt: updatedAt, updatedAt })) });
    }
    if (id === "") {
      const { owner, apps, paper } = JSON.parse(body.toString()) as { owner: string; apps: string[]; paper: Paper };
      const key = crypto.randomUUID();
      papers.set(key, { owner, revision: 1, apps, paper, updatedAt: new Date().toISOString() });
      return answer(201, { id: key });
    }
    const found = papers.get(id);
    if (!found) return answer(404, { error: "not_found" });
    if (kind === "images" && request.method === "POST") {
      images.set(`${id}/${url.searchParams.get("name")}`, body);
      return answer(201, { file: url.searchParams.get("name") });
    }
    if (kind === "images") {
      const image = images.get(`${id}/${file}`);
      return image ? void response.writeHead(200, { "content-type": "image/png", "x-content-type-options": "nosniff" }).end(image) : answer(404, { error: "not_found" });
    }
    if (kind === "published" && request.method === "PUT") {
      const { revision } = JSON.parse(body.toString()) as { revision: number };
      if (revision !== found.revision) return answer(409, { error: "revision_conflict" });
      found.published = { revision, paper: found.paper };
      return answer(200, { publishedRevision: revision });
    }
    if (kind === "published") return found.published ? answer(200, found.published) : answer(404, { error: "not_found" });
    if (request.method === "DELETE") {
      papers.delete(id);
      return answer(204);
    }
    if (request.method === "PUT") {
      const { revision, paper } = JSON.parse(body.toString()) as { revision: number; paper: Paper };
      if (revision !== found.revision) return answer(409, { error: "stale_revision" });
      papers.set(id, { ...found, paper, revision: revision + 1, updatedAt: new Date().toISOString() });
      return answer(200, { revision: revision + 1 });
    }
    return answer(200, { revision: found.revision, paper: found.paper });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  return { url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, papers, close: () => new Promise((resolve) => server.close(resolve)) };
}
