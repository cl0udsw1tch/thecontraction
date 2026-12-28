import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import { createRendererRegistry } from "./renderers/registry.js";

let server: Server;
let baseUrl: string;

beforeAll(async () => {
  const app = createApp(loadConfig({}), createRendererRegistry());
  await new Promise<void>((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

const base64 = (text: string) => Buffer.from(text).toString("base64");

async function render(body: unknown) {
  return fetch(`${baseUrl}/renders`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("paper-renderer-api", () => {
  it("reports health and the available renderers", async () => {
    const response = await fetch(`${baseUrl}/health`);
    expect(await response.json()).toEqual({ status: "ok", renderers: ["placeholder-html"] });
  });

  it("renders text files to one html artifact, entry first", async () => {
    const response = await render({
      entry: "main.tex",
      files: [
        { path: "a.tex", contentBase64: base64("second <file>") },
        { path: "main.tex", contentBase64: base64("\\section{Intro} Hello & goodbye") },
        { path: "figure.png", contentBase64: base64("not text") },
      ],
    });
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.ok).toBe(true);
    expect(body.artifacts).toHaveLength(1);
    const html = Buffer.from(body.artifacts[0].contentBase64, "base64").toString();
    expect(html.indexOf("main.tex")).toBeLessThan(html.indexOf("a.tex"));
    expect(html).toContain("Hello &amp; goodbye");
    expect(html).toContain("second &lt;file&gt;");
    expect(body.log).toContain("figure.png");
  });

  it("answers 200 with ok false when the document cannot be rendered", async () => {
    const response = await render({ format: "pdf", files: [{ path: "main.tex", contentBase64: base64("x") }] });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ ok: false, artifacts: [] });
  });

  it("rejects paths that escape the project", async () => {
    const response = await render({ files: [{ path: "../etc/passwd", contentBase64: "" }] });
    expect(response.status).toBe(400);
  });

  it("rejects an unknown renderer", async () => {
    const response = await render({ renderer: "latex", files: [] });
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: "unknown_renderer" });
  });
});
