import type { Caller, IdentifyCaller } from "@thecontraction/auth/api";
import { createDatabaseClient, type PrismaClient } from "@thecontraction/babel-db";
import { paperSchema, type Paper } from "@thecontraction/paper-contracts";
import express from "express";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { PaperEditorClient } from "./paper-editor-client.js";

// Needs a migrated Postgres, and empties it: BABEL_TEST_DATABASE_URL=postgresql://... npm test -w babel-api
const databaseUrl = process.env.BABEL_TEST_DATABASE_URL;

/** Stands in for the check of the access token, which packages/auth tests. */
const CALLERS: Record<string, Caller> = {
  "Bearer user": { status: "allowed", userId: "auth0|ann" },
  "Bearer second": { status: "allowed", userId: "auth0|bob" },
  "Bearer other": { status: "stranger" },
};
const identify: IdentifyCaller = async (authorization) => CALLERS[authorization ?? ""] ?? { status: "nobody" };
const AS_USER = { authorization: "Bearer user" };

const listen = (app: express.Express) =>
  new Promise<{ server: Server; url: string }>((resolve) => {
    const server = app.listen(0, () => resolve({ server, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}` }));
  });

/** Stands in for paper-editor-api, as its README documents it. */
interface Stored { id: string; owner: string; revision: number; apps: string[]; paper: Paper }
const stored = new Map<string, Stored>();
let reads = 0;
function fakePaperEditor() {
  const now = new Date().toISOString();
  const app = express();
  app.use(express.json());
  app.get("/health", (_request, response) => void response.json({ status: "ok" }));
  app.get("/papers", (request, response) => {
    const papers = [...stored.values()].filter(({ apps, owner }) => apps.includes(String(request.query.app)) && owner === request.query.owner);
    response.json({ papers: papers.map(({ id, revision, apps, paper: { title, authors, tags } }) => ({ id, revision, apps, title, authors, tags, createdAt: now, updatedAt: now })) });
  });
  app.post("/papers", (request, response) => {
    const id = crypto.randomUUID();
    stored.set(id, { id, owner: request.body.owner, revision: 1, apps: request.body.apps, paper: paperSchema.parse(request.body.paper) });
    response.status(201).json({ id });
  });
  app.use("/papers/:id", (request, response, next) => (stored.get(request.params.id)?.owner === request.query.owner ? next() : void response.status(404).json({ error: "not_found" })));
  app.get("/papers/:id", (request, response) => {
    reads++;
    response.json(stored.get(request.params.id));
  });
  app.put("/papers/:id", (request, response) => {
    const paper = stored.get(request.params.id)!;
    if (request.body.revision !== paper.revision) return void response.status(409).json({ error: "revision_conflict", revision: paper.revision });
    paper.paper = request.body.paper;
    response.json({ revision: ++paper.revision });
  });
  app.delete("/papers/:id", (request, response) => {
    stored.delete(request.params.id);
    response.status(204).end();
  });
  app.post("/papers/:id/images", express.raw({ type: "image/png" }), (request, response) => void response.status(201).json({ file: `${request.query.name}:${request.body.length}` }));
  app.get("/papers/:id/images/:file", (_request, response) => void response.set("content-security-policy", "sandbox").type("image/png").send(Buffer.from([1, 2, 3])));
  return app;
}

describe.skipIf(!databaseUrl)("babel-api", () => {
  let database: PrismaClient;
  let editor: { server: Server; url: string };
  let api: { server: Server; url: string };

  beforeAll(async () => {
    database = createDatabaseClient(databaseUrl!);
    editor = await listen(fakePaperEditor());
    api = await listen(createApp(database, new PaperEditorClient(editor.url), identify));
  });
  afterAll(async () => {
    api.server.close();
    editor.server.close();
    await database.$disconnect();
  });
  beforeEach(async () => {
    stored.clear();
    await database.paperFolder.deleteMany();
    await database.paperText.deleteMany();
    await database.$executeRaw`TRUNCATE "Folder" CASCADE`;
  });

  const call = async (method: string, path: string, body?: unknown, as = "user") => {
    const response = await fetch(`${api.url}/api${path}`, { method, headers: { authorization: `Bearer ${as}`, ...(body !== undefined && { "content-type": "application/json" }) }, ...(body !== undefined && { body: JSON.stringify(body) }) });
    const text = await response.text();
    return { status: response.status, body: text === "" ? null : JSON.parse(text) };
  };
  const newPaper = async (change: object = {}): Promise<string> => {
    const { status, body } = await call("POST", "/papers", { title: "Fixed points", authors: ["A. Author"], tags: ["draft"], folder: null, ...change });
    expect(status).toBe(201);
    return body.id;
  };
  const newFolder = async (name: string, parentId: string | null = null): Promise<string> => (await call("POST", "/folders", { name, parentId })).body.id;
  const papers = async () => (await call("GET", "/papers")).body.papers;
  const search = async (q: string, as = "user") => (await call("GET", `/papers/search?${new URLSearchParams({ q })}`, undefined, as)).body.results;

  it("is closed to everybody who isn't on the list", async () => {
    const id = await newPaper();
    const attempts: [string, string, unknown?][] = [["GET", "/papers"], ["POST", "/papers", {}], ["GET", "/papers/search?q=a"], ["GET", `/papers/${id}`], ["PUT", `/papers/${id}`, {}], ["PATCH", `/papers/${id}`, {}], ["DELETE", `/papers/${id}`], ["GET", `/papers/${id}/images/a.png`], ["POST", `/papers/${id}/images?name=a.png`, {}], ["GET", "/folders"], ["POST", "/folders", {}], ["GET", "/no-such-thing"]];
    for (const [as, status] of [["made-up", 401], ["other", 403]] as const) {
      for (const [method, path, body] of attempts) expect([method, path, (await call(method, path, body, as)).status]).toEqual([method, path, status]);
    }
    expect((await call("GET", "/health", undefined, "")).status).toBe(200);
  });

  it("keeps users out of each other's library", async () => {
    const folderId = await newFolder("Analysis");
    const id = await newPaper({ folder: { id: folderId } });
    expect(await search("fixed")).toHaveLength(1);
    const { paper } = (await call("GET", `/papers/${id}`)).body;
    const attempts: [string, string, unknown?][] = [["GET", `/papers/${id}`], ["PUT", `/papers/${id}`, { revision: 1, paper }], ["PATCH", `/papers/${id}`, { folderId: null }], ["DELETE", `/papers/${id}`], ["GET", `/papers/${id}/images/a.png`], ["POST", `/papers/${id}/images?name=a.png`, {}], ["PATCH", `/folders/${folderId}`, { name: "Theirs", parentId: null }], ["DELETE", `/folders/${folderId}`], ["POST", "/folders", { name: "Inside", parentId: folderId }], ["POST", "/papers", { title: "", authors: [], tags: [], folder: { id: folderId } }]];
    for (const [method, path, body] of attempts) expect([method, path, (await call(method, path, body, "second")).status]).toEqual([method, path, 404]);
    expect((await call("GET", "/papers", undefined, "second")).body).toEqual({ papers: [] });
    expect((await call("GET", "/folders", undefined, "second")).body).toEqual({ folders: [] });
    expect(await search("fixed", "second")).toEqual([]);
    // Their folder can have the same name, and mine and my search copy are untouched
    const theirs = (await call("POST", "/folders", { name: "Analysis", parentId: null }, "second")).body.id;
    expect((await call("PATCH", `/folders/${folderId}`, { name: "Analysis", parentId: theirs })).status).toBe(404);
    expect((await call("GET", "/folders")).body.folders).toEqual([{ id: folderId, name: "Analysis", parentId: null }]);
    expect(await papers()).toMatchObject([{ id, folderId }]);
    const readsSoFar = reads;
    expect(await search("fixed")).toHaveLength(1);
    expect(reads).toBe(readsSoFar);
  });

  it("reports health", async () => {
    expect(await call("GET", "/health")).toEqual({ status: 200, body: { status: "ok", checks: { database: "ok", paperEditor: "ok" } } });
  });

  it("creates a paper in a new or existing folder, and lists only papers marked for babel", async () => {
    await newPaper({ folder: { name: "Analysis" } });
    await newPaper({ title: "", folder: { name: "Analysis" } });
    stored.set("other", { ...[...stored.values()][0]!, id: crypto.randomUUID(), apps: ["another"] });
    const { folders } = (await call("GET", "/folders")).body;
    expect(folders).toMatchObject([{ name: "Analysis", parentId: null }]);
    expect(await papers()).toMatchObject([
      { title: [{ type: "text", text: "Fixed points" }], tags: ["draft"], folderId: folders[0].id },
      { title: [], folderId: folders[0].id },
    ]);
  });

  it("creates nothing in a folder that doesn't exist", async () => {
    const answer = await call("POST", "/papers", { title: "", authors: [], tags: [], folder: { id: crypto.randomUUID() } });
    expect(answer).toEqual({ status: 404, body: { error: "folder_not_found" } });
    expect(stored.size).toBe(0);
  });

  it("moves a paper and deletes it", async () => {
    const id = await newPaper();
    const folderId = await newFolder("Analysis");
    expect((await call("PATCH", `/papers/${id}`, { folderId })).status).toBe(204);
    expect(await papers()).toMatchObject([{ folderId }]);
    await call("PATCH", `/papers/${id}`, { folderId: null });
    expect(await papers()).toMatchObject([{ folderId: null }]);
    expect((await call("DELETE", `/papers/${id}`)).status).toBe(204);
    expect((await call("DELETE", `/papers/${id}`)).status).toBe(404);
    expect((await call("PATCH", `/papers/${id}`, { folderId })).status).toBe(404);
  });

  it("keeps folder names unique in one place, also at the top", async () => {
    const parent = await newFolder("Notes");
    expect(await call("POST", "/folders", { name: "Notes", parentId: null })).toEqual({ status: 409, body: { error: "folder_name_taken" } });
    const inside = await newFolder("Notes", parent);
    expect((await call("PATCH", `/folders/${inside}`, { name: "Notes", parentId: null })).status).toBe(409);
    expect((await call("PATCH", `/folders/${inside}`, { name: "Old", parentId: null })).body).toMatchObject({ name: "Old", parentId: null });
  });

  it("refuses to put a folder inside itself, also when two moves race", async () => {
    const [a, b] = [await newFolder("a"), await newFolder("b")];
    const moves = await Promise.all([call("PATCH", `/folders/${a}`, { name: "a", parentId: b }), call("PATCH", `/folders/${b}`, { name: "b", parentId: a })]);
    expect(moves.map(({ status }) => status).sort()).toEqual([200, 400]);
    expect((await call("PATCH", `/folders/${a}`, { name: "a", parentId: a })).body).toEqual({ error: "folder_inside_itself" });
  });

  it("deletes a folder but nothing in it", async () => {
    const top = await newFolder("top");
    const middle = await newFolder("same", top);
    const inner = await newFolder("same", middle);
    const id = await newPaper({ folder: { id: middle } });
    expect((await call("DELETE", `/folders/${middle}`)).status).toBe(204);
    expect((await call("GET", "/folders")).body.folders).toEqual(expect.arrayContaining([{ id: inner, name: "same", parentId: top }]));
    expect(await papers()).toMatchObject([{ id, folderId: null }]);
  });

  it("finds papers by title, tag, author and text, without reading unchanged papers again", async () => {
    const id = await newPaper({ title: "Itô's formula", tags: ["100%_sure"] });
    await newPaper({ title: "Another" });
    const { revision, paper } = (await call("GET", `/papers/${id}`)).body;
    paper.sections[0].blocks = [
      { id: "p", tags: [], type: "paragraph", content: [{ type: "text", text: "The quadratic variation of " }, { type: "inlineMath", tex: "W" }, { type: "text", text: " is not zero." }] },
    ];
    await search("anything");
    expect((await call("PUT", `/papers/${id}`, { revision, paper })).body).toEqual({ revision: 2 });

    expect(await search("zero QUADRATIC")).toEqual([{ id, snippet: "The quadratic variation of … is not zero." }]);
    const readsSoFar = reads;
    expect(await search("ito")).toEqual([{ id, snippet: null }]);
    expect(await search("0%_s")).toHaveLength(1);
    expect(await search("%")).toHaveLength(1);
    expect(await search("author")).toHaveLength(2);
    expect(await search("ito another")).toEqual([]);
    expect(await search(" ")).toEqual([]);
    expect(reads).toBe(readsSoFar);

    await call("DELETE", `/papers/${id}`);
    expect(await search("ito")).toEqual([]);
    expect(await database.paperText.count()).toBe(1);
  });

  it("passes saves and images on, with the paper editor's answers", async () => {
    const id = await newPaper();
    const { paper } = (await call("GET", `/papers/${id}`)).body;
    expect(await call("PUT", `/papers/${id}`, { revision: 9, paper })).toEqual({ status: 409, body: { error: "revision_conflict", revision: 1 } });
    const upload = await fetch(`${api.url}/api/papers/${id}/images?name=a%26b.png`, { method: "POST", headers: { ...AS_USER, "content-type": "image/png" }, body: new Uint8Array(5) });
    expect(await upload.json()).toEqual({ file: "a&b.png:5" });
    const image = await fetch(`${api.url}/api/papers/${id}/images/a.png`, { headers: AS_USER });
    expect(image.headers.get("content-type")).toBe("image/png");
    expect(image.headers.get("content-security-policy")).toBe("sandbox");
    expect((await image.arrayBuffer()).byteLength).toBe(3);
  });

  it("answers wrong requests with what is wrong", async () => {
    expect((await call("GET", "/papers/nope")).status).toBe(404);
    expect((await call("GET", "/nope")).status).toBe(404);
    expect((await call("POST", "/folders", { name: " ", parentId: null })).status).toBe(400);
    // What another web page could send without being asked first
    const simple = await fetch(`${api.url}/api/folders`, { method: "POST", headers: AS_USER, body: JSON.stringify({ name: "x", parentId: null }) });
    expect(simple.status).toBe(400);
    const down = await listen(createApp(database, new PaperEditorClient("http://127.0.0.1:1"), identify));
    const answer = await fetch(`${down.url}/api/papers`, { headers: AS_USER });
    expect([answer.status, await answer.json()]).toEqual([502, { error: "paper_editor_unavailable" }]);
    expect((await fetch(`${down.url}/api/health`)).status).toBe(503);
    down.server.close();
  });
});
