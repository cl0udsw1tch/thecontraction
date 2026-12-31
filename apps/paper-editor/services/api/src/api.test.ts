import { access, mkdtemp, readdir, rm } from "node:fs/promises";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { LocalFileStore } from "@thecontraction/file-store";
import type { Paper } from "@thecontraction/paper-contracts";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { createDatabase, type Database } from "./database.js";
import { imageName } from "./modules/images/images-service.js";

const paper = (changes: Partial<Paper> = {}): Paper => ({
  id: "paper",
  tags: [],
  schemaVersion: 1,
  title: [{ type: "text", text: "On contractions" }],
  authors: ["A. Author"],
  blocks: [],
  sections: [{ id: "s1", tags: [], type: "section", title: [], numbered: true, blocks: [], sections: [] }],
  ...changes,
});

it("names images after the upload and their content", () => {
  const one = Buffer.from("one");
  expect(imageName("Figure 1 (final).PNG", "image/png", one)).toMatch(/^figure-1-final-[0-9a-f]{12}\.png$/);
  expect(imageName("../../é tude.svg", "image/svg+xml", one)).toMatch(/^e-tude-[0-9a-f]{12}\.svg$/);
  expect(imageName("図.jpeg", "image/jpeg", one)).toMatch(/^image-[0-9a-f]{12}\.jpg$/);
  expect(imageName("a.png", "image/png", one)).not.toBe(imageName("a.png", "image/png", Buffer.from("two")));
});

// Needs a migrated Postgres it may empty: PAPER_EDITOR_TEST_DATABASE_URL=postgresql://... npm test -w paper-editor-api
const databaseUrl = process.env.PAPER_EDITOR_TEST_DATABASE_URL;

describe.skipIf(!databaseUrl)("paper-editor-api", () => {
  let database: Database;
  let server: Server;
  let baseUrl: string;
  let folder: string;

  const send = async (method: string, path: string, body?: unknown) => {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      ...(body !== undefined && { headers: { "content-type": "application/json" }, body: JSON.stringify(body) }),
    });
    const text = await response.text();
    return { status: response.status, body: text === "" ? undefined : JSON.parse(text) };
  };
  const create = async (apps: string[] = ["babel"], content?: Paper, owner = "ann") => (await send("POST", "/papers", { owner, apps, paper: content })).body.id as string;
  const list = async (query = "") => ((await send("GET", `/papers${query}`)).body.papers as { id: string }[]).map(({ id }) => id);
  const upload = (id: string, content: BodyInit, type = "image/png", name = "plot.png") =>
    fetch(`${baseUrl}/papers/${id}/images?name=${encodeURIComponent(name)}`, { method: "POST", headers: { "content-type": type }, body: content });

  beforeAll(async () => {
    database = createDatabase(databaseUrl!);
    folder = await mkdtemp(join(tmpdir(), "paper-editor-"));
    await new Promise<void>((resolve) => {
      server = createApp(database, new LocalFileStore(folder)).listen(0, () => resolve());
    });
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  beforeEach(() => database.paper.deleteMany());
  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await database.$disconnect();
    await rm(folder, { recursive: true });
  });

  it("reports health", async () => {
    expect(await send("GET", "/health")).toEqual({ status: 200, body: { status: "ok", checks: { database: "ok" } } });
  });

  it("creates an empty paper that opens", async () => {
    const created = await send("POST", "/papers", { owner: "ann", apps: ["babel"] });
    expect(created).toMatchObject({ status: 201, body: { revision: 1, publishedRevision: null, apps: ["babel"] } });
    const opened = await send("GET", `/papers/${created.body.id}`);
    expect(opened).toMatchObject({ status: 200, body: { ...created.body, paper: { title: [], sections: [{ type: "section" }] } } });
    expect(opened.body).not.toHaveProperty("document");
  });

  it("gives back exactly the paper it was given", async () => {
    const content = paper({ authors: ["A\0B"], title: [{ type: "text", text: "\\u0000 \0 \ud800 ∀x 𝔽" }], blocks: [{ id: "m", tags: ["a"], type: "equation", tex: "\\alpha", numbered: true }] });
    const id = await create(["babel"], content);
    expect((await send("GET", `/papers/${id}`)).body.paper).toEqual(content);
  });

  it("saves, and lists what was saved without the text", async () => {
    const id = await create();
    const saved = await send("PUT", `/papers/${id}`, { revision: 1, paper: paper({ tags: ["draft"] }) });
    expect(saved).toMatchObject({ status: 200, body: { revision: 2 } });
    const { papers } = (await send("GET", "/papers")).body;
    expect(papers).toEqual([
      { id, revision: 2, publishedRevision: null, apps: ["babel"], createdAt: expect.any(String), updatedAt: saved.body.updatedAt, title: paper().title, authors: ["A. Author"], tags: ["draft"] },
    ]);
  });

  it("refuses to save over a newer revision", async () => {
    const id = await create();
    await send("PUT", `/papers/${id}`, { revision: 1, paper: paper({ authors: ["New"] }) });
    const stale = await send("PUT", `/papers/${id}`, { revision: 1, paper: paper({ authors: ["Old"] }) });
    expect(stale).toEqual({ status: 409, body: { error: "revision_conflict", revision: 2 } });
    expect((await send("GET", `/papers/${id}`)).body).toMatchObject({ revision: 2, paper: { authors: ["New"] } });
  });

  it("lets only one of several saves at once through", async () => {
    const id = await create();
    const saves = await Promise.all(Array.from({ length: 8 }, () => send("PUT", `/papers/${id}`, { revision: 1, paper: paper() })));
    expect(saves.map(({ status }) => status).sort()).toEqual([200, ...Array(7).fill(409)]);
  });

  it("filters by app and tag, newest change first", async () => {
    const first = await create(["babel"], paper({ tags: ["draft"] }));
    const both = await create(["babel", "journal"]);
    const none = await create([]);
    expect(await list()).toEqual([none, both, first]);
    expect(await list("?app=babel")).toEqual([both, first]);
    expect(await list("?app=journal")).toEqual([both]);
    expect(await list("?app=babel&tag=draft")).toEqual([first]);
    await send("PUT", `/papers/${first}`, { revision: 1, paper: paper() });
    expect(await list("?app=babel")).toEqual([first, both]);
  });

  it("changes the apps without touching the revision", async () => {
    const id = await create();
    expect(await send("PATCH", `/papers/${id}`, { apps: ["journal"] })).toEqual({ status: 200, body: { apps: ["journal"] } });
    expect((await send("GET", `/papers/${id}`)).body).toMatchObject({ revision: 1, apps: ["journal"] });
    expect((await send("PUT", `/papers/${id}`, { revision: 1, paper: paper() })).status).toBe(200);
  });

  it("keeps the published version apart from the edits", async () => {
    const id = await create(["journal"], paper({ authors: ["First"] }));
    expect(await send("GET", `/papers/${id}/published`)).toEqual({ status: 404, body: { error: "not_found" } });
    expect(await send("PUT", `/papers/${id}/published`, { revision: 1 })).toEqual({ status: 200, body: { publishedRevision: 1 } });
    await send("PUT", `/papers/${id}`, { revision: 1, paper: paper({ authors: ["Second"] }) });
    expect((await send("GET", `/papers/${id}/published`)).body).toEqual({ revision: 1, paper: paper({ authors: ["First"] }) });
    expect((await send("GET", `/papers/${id}`)).body).toMatchObject({ revision: 2, publishedRevision: 1, paper: { authors: ["Second"] } });
    // Somebody saved after the caller looked
    expect(await send("PUT", `/papers/${id}/published`, { revision: 1 })).toEqual({ status: 409, body: { error: "revision_conflict", revision: 2 } });
    await send("PUT", `/papers/${id}/published`, { revision: 2 });
    expect((await send("GET", `/papers/${id}/published`)).body).toMatchObject({ revision: 2, paper: { authors: ["Second"] } });
    expect((await send("PUT", `/papers/${crypto.randomUUID()}/published`, { revision: 1 })).status).toBe(404);
  });

  it("shows somebody else's paper to nobody who says who they are", async () => {
    const id = await create();
    const { file } = (await (await upload(id, "x")).json()) as { file: string };
    await send("PUT", `/papers/${id}/published`, { revision: 1 });
    const attempts: [string, string, unknown?][] = [["GET", ""], ["PUT", "", { revision: 1, paper: paper() }], ["PATCH", "", { apps: [] }], ["GET", "/published"], ["PUT", "/published", { revision: 1 }], ["GET", `/images/${file}`], ["POST", "/images"], ["DELETE", ""]];
    for (const [method, path, body] of attempts) expect([method, path, await send(method, `/papers/${id}${path}?owner=bob`, body)]).toEqual([method, path, { status: 404, body: { error: "not_found" } }]);
    for (const query of ["owner=", "owner=ann&owner=bob"]) expect((await send("GET", `/papers/${id}?${query}`)).status).toBe(400);
    expect((await send("GET", `/papers/${id}?owner=ann`)).body).toMatchObject({ id, revision: 1 });
    expect([await list("?owner=bob"), await list("?owner=ann")]).toEqual([[], [id]]);
  });

  it("makes one paper of a request sent twice", async () => {
    const id = crypto.randomUUID();
    const body = { id, owner: "ann", apps: ["babel"], paper: paper() };
    expect(await send("POST", "/papers", body)).toMatchObject({ status: 201, body: { id, revision: 1 } });
    await send("PUT", `/papers/${id}`, { revision: 1, paper: paper({ authors: ["Newer"] }) });
    expect(await send("POST", "/papers", body)).toMatchObject({ status: 200, body: { id, revision: 2 } });
    expect((await send("GET", `/papers/${id}`)).body.paper.authors).toEqual(["Newer"]);
    expect(await send("POST", "/papers", { ...body, owner: "bob" })).toEqual({ status: 409, body: { error: "id_taken" } });
    expect(await list()).toEqual([id]);
  });

  it("refuses what breaks the format", async () => {
    const id = await create();
    const invalid = await send("PUT", `/papers/${id}`, { revision: 1, paper: { ...paper(), sections: [] } });
    expect(invalid).toMatchObject({ status: 400, body: { error: "invalid_paper", issues: [{ path: ["sections"] }] } });
    for (const body of [{}, { apps: "babel" }, { apps: ["Babel!"] }, { apps: ["a", "a"] }, { apps: [], extra: 1 }, { apps: [], owner: "" }, { apps: [], id: "mine" }])
      expect(await send("POST", "/papers", { owner: "ann", ...body })).toMatchObject({ status: 400, body: { error: "invalid_request" } });
    // A web page can send this one without asking first
    expect((await fetch(`${baseUrl}/papers`, { method: "POST", body: '{"apps":[]}' })).status).toBe(400);
    expect((await fetch(`${baseUrl}/papers`, { method: "POST", headers: { "content-type": "application/json" }, body: "{" })).status).toBe(400);
  });

  it("saves a paper that still needs fixing", async () => {
    const id = await create();
    const unfinished = paper({
      blocks: [
        { id: "f", tags: [], type: "figure", file: "gone.png", width: 50, caption: [] },
        { id: "p", tags: [], type: "paragraph", content: [{ type: "reference", targetId: "nowhere" }] },
      ],
    });
    expect((await send("PUT", `/papers/${id}`, { revision: 1, paper: unfinished })).status).toBe(200);
  });

  it("stores an image once and serves it", async () => {
    const id = await create();
    const content = new Uint8Array([137, 80, 78, 71, 0, 255]);
    const first = await upload(id, content);
    expect(first.status).toBe(201);
    const { file } = (await first.json()) as { file: string };
    expect(await (await upload(id, content)).json()).toEqual({ file });
    expect(await database.image.count()).toBe(1);
    expect(await readdir(join(folder, id))).toEqual([file]);
    const served = await fetch(`${baseUrl}/papers/${id}/images/${file}`);
    expect(new Uint8Array(await served.arrayBuffer())).toEqual(content);
    expect(served.headers.get("content-type")).toBe("image/png");
    expect(served.headers.get("content-security-policy")).toContain("sandbox");
    expect((await fetch(`${baseUrl}/papers/${await create()}/images/${file}`)).status).toBe(404);
  });

  it("refuses what isn't an accepted image", async () => {
    const id = await create();
    expect((await upload(id, "<b>hi</b>", "text/html")).status).toBe(415);
    expect((await upload(id, new Uint8Array(10 * 1024 * 1024 + 1))).status).toBe(413);
    const nobody = crypto.randomUUID();
    expect((await upload(nobody, "x")).status).toBe(404);
    await expect(access(join(folder, nobody))).rejects.toThrow();
  });

  it("deletes a paper with its images", async () => {
    const id = await create();
    await upload(id, "x");
    expect((await send("DELETE", `/papers/${id}`)).status).toBe(204);
    expect(await database.image.count()).toBe(0);
    await expect(access(join(folder, id))).rejects.toThrow();
    for (const [method, body] of [["GET"], ["DELETE"], ["PUT", { revision: 1, paper: paper() }], ["PATCH", { apps: [] }]] as const)
      expect(await send(method, `/papers/${id}`, body)).toEqual({ status: 404, body: { error: "not_found" } });
    expect((await send("GET", "/papers/not-an-id")).status).toBe(404);
    expect((await send("GET", "/nothing")).status).toBe(404);
  });
});
