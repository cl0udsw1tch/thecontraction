import { mkdtemp, rm } from "node:fs/promises";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Caller } from "@thecontraction/auth/api";
import { LocalFileStore } from "@thecontraction/file-store";
import type { SolutionInput } from "@thecontraction/journal-contracts";
import type { Paper } from "@thecontraction/paper-contracts";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { createDatabase, type Database } from "./database.js";
import { PaperEditorClient } from "./paper-editor-client.js";
import { startPaperApi } from "./test-paper-api.js";

// Needs a migrated Postgres it may empty: JOURNAL_TEST_DATABASE_URL=postgresql://... npm test -w journal-api
const databaseUrl = process.env.JOURNAL_TEST_DATABASE_URL;
/** Stands in for the check of the access token, which packages/auth tests. */
const CALLERS: Record<string, Caller> = {
  "Bearer owner": { status: "allowed", userId: "auth0|ann" },
  "Bearer second": { status: "allowed", userId: "auth0|bob" },
  "Bearer other": { status: "stranger" },
};
const identify = async (authorization?: string) => {
  if (authorization === "Bearer unknowable") throw new Error("Auth0 can't be reached");
  return CALLERS[authorization ?? ""] ?? { status: "nobody" as const };
};

const solution = (changes: Partial<SolutionInput> = {}): SolutionInput => ({
  title: "Two Sum",
  difficulty: "Easy",
  topics: ["Array"],
  url: "https://leetcode.com/problems/two-sum/",
  description: "Find two numbers that add up to a target.",
  solvedOn: "2026-01-18",
  explanation: [],
  code: [{ language: "Python", source: "pass" }],
  ...changes,
});

describe.skipIf(!databaseUrl)("journal-api", () => {
  let database: Database;
  let paperApi: Awaited<ReturnType<typeof startPaperApi>>;
  let files: LocalFileStore;
  let folder: string;
  let server: Server;
  let baseUrl: string;

  const request = (method: string, path: string, body?: unknown, as = "owner") =>
    fetch(`${baseUrl}/api${path}`, {
      method,
      headers: { ...(as !== "" && { authorization: `Bearer ${as}` }), ...(body !== undefined && { "content-type": "application/json" }) },
      ...(body !== undefined && { body: JSON.stringify(body) }),
    });
  const send = async (method: string, path: string, body?: unknown, as = "owner") => {
    const response = await request(method, path, body, as);
    const text = await response.text();
    return { status: response.status, body: text === "" ? undefined : JSON.parse(text) };
  };
  const read = (path: string) => send("GET", path, undefined, "");
  const write = async (title: string, tags: string[] = [], details = { summary: "", formula: "" }) => (await send("POST", "/writing", { title, authors: ["Ann"], tags, ...details })).body.id as string;
  const edit = async (id: string, change: (paper: Paper) => Paper) => {
    const { revision, paper } = (await send("GET", `/writing/${id}/paper`)).body;
    expect((await send("PUT", `/writing/${id}/paper`, { revision, paper: change(paper) })).status).toBe(200);
  };
  const publish = async (id: string) => expect((await send("PUT", `/writing/${id}/published`)).status).toBe(204);
  const text = (value: string) => [{ type: "text" as const, text: value }];

  beforeAll(async () => {
    database = createDatabase(databaseUrl!);
    folder = await mkdtemp(join(tmpdir(), "journal-"));
    files = new LocalFileStore(folder);
    paperApi = await startPaperApi();
  });
  beforeEach(async () => {
    server?.close();
    await Promise.all([database.article.deleteMany(), database.solution.deleteMany()]);
    paperApi.papers.clear();
    await new Promise<void>((resolve) => {
      server = createApp({ database, paperEditor: new PaperEditorClient(paperApi.url), files, identify }).listen(0, () => resolve());
    });
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(async () => {
    server.close();
    await paperApi.close();
    await database.$disconnect();
    await rm(folder, { recursive: true });
  });

  it("tells writers from everybody else", async () => {
    expect((await send("GET", "/session")).body).toEqual({ canWrite: true });
    for (const as of ["", "other", "made-up", "unknowable"]) expect(await send("GET", "/session", undefined, as)).toEqual({ status: 200, body: { canWrite: false } });
  });

  it("lets nobody but writers write", async () => {
    const id = await write("Private");
    const { id: solved } = (await send("POST", "/solutions", solution())).body;
    const attempts: [string, string, unknown?][] = [
      ["GET", "/writing"],
      ["POST", "/writing", { title: "", authors: [], tags: [], summary: "", formula: "" }],
      ["GET", `/writing/${id}`],
      ["PATCH", `/writing/${id}`, { summary: "", formula: "" }],
      ["DELETE", `/writing/${id}`],
      ["PUT", `/writing/${id}/published`],
      ["DELETE", `/writing/${id}/published`],
      ["GET", `/writing/${id}/paper`],
      ["PUT", `/writing/${id}/paper`, {}],
      ["GET", `/writing/${id}/images/a.png`],
      ["POST", `/writing/${id}/images?name=a.png`, {}],
      ["POST", "/solutions", solution()],
      ["PUT", `/solutions/${solved}`, solution()],
      ["DELETE", `/solutions/${solved}`],
    ];
    for (const [as, status] of [["", 401], ["made-up", 401], ["other", 403], ["unknowable", 503]] as const) {
      for (const [method, path, body] of attempts) expect([method, path, (await send(method, path, body, as)).status]).toEqual([method, path, status]);
    }
  });

  it("keeps writers out of each other's work", async () => {
    const id = await write("Mine");
    const { id: solved } = (await send("POST", "/solutions", solution())).body;
    expect([...paperApi.papers.values()].map(({ owner }) => owner)).toEqual(["auth0|ann"]);
    expect((await send("GET", "/writing", undefined, "second")).body).toEqual({ articles: [] });
    const attempts: [string, string, unknown?][] = [
      ["GET", `/writing/${id}`],
      ["PATCH", `/writing/${id}`, { summary: "theirs", formula: "" }],
      ["DELETE", `/writing/${id}`],
      ["PUT", `/writing/${id}/published`],
      ["DELETE", `/writing/${id}/published`],
      ["GET", `/writing/${id}/paper`],
      ["PUT", `/writing/${id}/paper`, { revision: 1, paper: {} }],
      ["GET", `/writing/${id}/images/a.png`],
      ["POST", `/writing/${id}/images?name=a.png`, {}],
      ["PUT", `/solutions/${solved}`, solution({ title: "Theirs" })],
      ["DELETE", `/solutions/${solved}`],
    ];
    for (const [method, path, body] of attempts) expect([method, path, (await send(method, path, body, "second")).status]).toEqual([method, path, 404]);
    expect((await send("GET", `/writing/${id}`)).body).toMatchObject({ isPublished: false, summary: "" });
    expect((await read("/solutions/two-sum")).body.title).toBe("Two Sum");
    expect(JSON.stringify((await read("/solutions/two-sum")).body)).not.toContain("auth0");
  });

  it("gives an address once, whoever writes", async () => {
    await publish(await write("Same"));
    const { id } = (await send("POST", "/writing", { title: "Same", authors: ["Bob"], tags: [], summary: "", formula: "" }, "second")).body;
    expect((await send("GET", `/writing/${id}`, undefined, "second")).body.slug).toBe("same-2");
    expect((await send("PUT", `/writing/${id}/published`, undefined, "second")).status).toBe(204);
    expect((await read("/articles")).body.articles.map(({ slug }: { slug: string }) => slug).sort()).toEqual(["same", "same-2"]);
    expect(JSON.stringify((await read("/articles/same")).body)).not.toContain("auth0");
  });

  it("shows readers an article only once it is published, and changes only when they are", async () => {
    const id = await write("Tensors I: Construction", ["Mathematics"]);
    expect(paperApi.papers.values().next().value).toMatchObject({ apps: ["journal"] });
    expect((await read("/articles")).body).toEqual({ articles: [] });
    expect((await send("GET", `/writing/${id}`)).body).toMatchObject({ isPublished: false, publishedAt: null, slug: "tensors-i-construction", hasChanges: false });
    await edit(id, (paper) => ({ ...paper, sections: [{ ...paper.sections[0]!, blocks: [{ id: "p", tags: [], type: "paragraph", content: text("How it begins.") }] }] }));

    await publish(id);
    const { articles } = (await read("/articles")).body;
    expect(articles).toEqual([{ slug: "tensors-i-construction", title: text("Tensors I: Construction"), tags: ["Mathematics"], summary: text("How it begins."), cover: null, publishedAt: expect.any(String) }]);
    expect((await read("/articles/tensors-i-construction")).body.content).toMatchObject({ type: "paper", paper: { authors: ["Ann"] } });

    await edit(id, (paper) => ({ ...paper, title: text("Tensors, again") }));
    expect((await send("GET", `/writing/${id}`)).body).toMatchObject({ hasChanges: true, title: text("Tensors, again") });
    expect((await read("/articles/tensors-i-construction")).body.title).toEqual(text("Tensors I: Construction"));

    await publish(id);
    expect((await read("/articles/tensors-i-construction")).body).toMatchObject({ title: text("Tensors, again"), publishedAt: articles[0].publishedAt });
    expect((await send("GET", `/writing/${id}`)).body.hasChanges).toBe(false);
  });

  it("takes an article down, and deletes only drafts", async () => {
    const id = await write("One");
    await publish(id);
    expect((await send("DELETE", `/writing/${id}`)).status).toBe(409);
    await send("DELETE", `/writing/${id}/published`);
    expect((await read("/articles/one")).status).toBe(404);
    expect((await send("GET", `/writing/${id}`)).body).toMatchObject({ isPublished: false, slug: "one" });
    expect((await send("DELETE", `/writing/${id}`)).status).toBe(204);
    expect((await send("GET", `/writing/${id}`)).status).toBe(404);
    expect(paperApi.papers.size).toBe(0);
  });

  it("gives articles with the same title different addresses", async () => {
    for (const _ of [1, 2, 3]) await publish(await write("Same"));
    await publish(await write("図"));
    expect((await read("/articles")).body.articles.map(({ slug }: { slug: string }) => slug).sort()).toEqual(["article", "same", "same-2", "same-3"]);
  });

  it("shows the summary and the formula chosen for the list", async () => {
    const id = await write("One", [], { summary: "In short.", formula: "e^x" });
    await publish(id);
    expect((await read("/articles")).body.articles[0]).toMatchObject({ summary: text("In short."), cover: { type: "formula", tex: "e^x" } });
    await send("PATCH", `/writing/${id}`, { summary: "Shorter.", formula: "" });
    expect((await read("/articles")).body.articles[0]).toMatchObject({ summary: text("Shorter."), cover: null });
  });

  it("gives readers only the images that are published", async () => {
    const id = await write("Pictures");
    for (const name of ["shown.png", "later.png"]) expect((await send("POST", `/writing/${id}/images?name=${name}`, { content: name })).status).toBe(201);
    const figure = (file: string) => ({ id: file.replace(".", "-"), tags: [], type: "figure" as const, file, width: 50, caption: [] });
    await edit(id, (paper) => ({ ...paper, blocks: [figure("shown.png")] }));
    await publish(id);
    await edit(id, (paper) => ({ ...paper, blocks: [figure("later.png")] }));
    const image = await request("GET", "/articles/pictures/files/shown.png", undefined, "");
    expect([image.status, image.headers.get("content-type"), await image.json()]).toEqual([200, "image/png", { content: "shown.png" }]);
    expect((await read("/articles/pictures/files/later.png")).status).toBe(404);
    expect((await read("/articles")).body.articles[0].cover).toEqual({ type: "image", url: "/articles/pictures/files/shown.png" });
    await send("DELETE", `/writing/${id}/published`);
    expect((await read("/articles/pictures/files/shown.png")).status).toBe(404);
  });

  it("finds articles by their words", async () => {
    const id = await write("Itô calculus", ["Probability"]);
    await edit(id, (paper) => ({ ...paper, blocks: [{ id: "p", tags: [], type: "paragraph", content: text("A 100% sure martingale") }] }));
    await publish(id);
    await publish(await write("Something else"));
    const found = async (query: string) => (await read(`/articles?${new URLSearchParams({ q: query })}`)).body.articles.length as number;
    expect([await found("ito MARTIN"), await found("probability"), await found("ito else"), await found("%"), await found("_"), await found(" ")]).toEqual([1, 1, 0, 1, 0, 2]);
  });

  it("shows an article that is a PDF", async () => {
    const { id } = await database.article.create({ data: { owner: "auth0|ann", slug: "SIMPLE", pdfPages: 2, title: text("Fluids"), tags: ["Physics"], figures: ["cover.jpg"], search: "fluids" } });
    for (const name of ["paper.pdf", "page-01.jpg", "page-02.jpg", "cover.jpg"]) await files.put(`${id}/${name}`, Buffer.from(name), "");
    expect((await read("/articles/SIMPLE")).status).toBe(404);
    expect((await read("/articles/SIMPLE/files/paper.pdf")).status).toBe(404);
    await publish(id);
    expect((await read("/articles/SIMPLE")).body).toMatchObject({ content: { type: "pdf", pages: 2 }, title: text("Fluids") });
    const status = async (name: string) => (await request("GET", `/articles/SIMPLE/files/${name}`, undefined, "")).status;
    expect([await status("paper.pdf"), await status("page-02.jpg"), await status("cover.jpg"), await status("page-03.jpg"), await status("..%2Fpaper.pdf")]).toEqual([200, 200, 200, 404, 404]);
    expect((await send("GET", `/writing/${id}`)).body).toMatchObject({ kind: "pdf", isPublished: true, hasChanges: false });
    expect((await send("GET", `/writing/${id}/paper`)).status).toBe(404);
  });

  it("answers 409 to a save over a newer version", async () => {
    const id = await write("One");
    const { paper } = (await send("GET", `/writing/${id}/paper`)).body;
    expect((await send("PUT", `/writing/${id}/paper`, { revision: 7, paper })).status).toBe(409);
  });

  it("keeps solutions, latest first", async () => {
    const first = (await send("POST", "/solutions", solution({ explanation: [[], [{ type: "inlineMath", tex: "O(n)" }]] }))).body;
    expect(first).toMatchObject({ slug: "two-sum", solvedOn: "2026-01-18", explanation: [[{ type: "inlineMath", tex: "O(n)" }]] });
    const second = (await send("POST", "/solutions", solution({ solvedOn: "2026-02-01" }))).body;
    expect((await read("/solutions")).body.solutions.map(({ slug }: { slug: string }) => slug)).toEqual(["two-sum-2", "two-sum"]);
    expect((await send("PUT", `/solutions/${second.id}`, solution({ title: "Three Sum" }))).body).toMatchObject({ title: "Three Sum", slug: "two-sum-2" });
    expect((await read("/solutions/two-sum-2")).body).toMatchObject({ title: "Three Sum", code: [{ language: "Python", source: "pass" }] });
    await send("DELETE", `/solutions/${second.id}`);
    expect((await read("/solutions/two-sum-2")).status).toBe(404);
  });

  it("refuses a solution that isn't complete, or links to something other than a page", async () => {
    const python = { language: "Python" as const, source: "pass" };
    for (const wrong of [{ title: " " }, { url: "javascript:alert(1)" }, { code: [] }, { code: [python, python] }, { topics: ["Array", "Array"] }, { solvedOn: "2026-02-30" }]) {
      expect([wrong, (await send("POST", "/solutions", { ...solution(), ...wrong })).status]).toEqual([wrong, 400]);
    }
  });

  it("answers 404 to what isn't there", async () => {
    for (const path of ["/articles/none", "/solutions/none", "/nothing", "/writing/none"]) expect((await send("GET", path)).status).toBe(404);
    expect((await send("PUT", `/writing/${crypto.randomUUID()}/published`)).status).toBe(404);
  });
});
