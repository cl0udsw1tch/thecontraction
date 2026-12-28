import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "./app.js";
import { loadConfig } from "./config.js";
import type { HealthService } from "./modules/health/health-service.js";
import { RendererClient } from "./modules/render/renderer-client.js";

const config = loadConfig({ BABEL_DATABASE_URL: "postgresql://unused" });

function listen(app: ReturnType<typeof createApp> | import("express").Express): Promise<{ server: Server; url: string }> {
  return new Promise((resolve) => {
    const server = app.listen(0, () => resolve({ server, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}` }));
  });
}

describe("GET /api/health", () => {
  let api: { server: Server; url: string };
  let healthy = true;

  beforeAll(async () => {
    const health = {
      check: async () => ({
        status: healthy ? "ok" : "down",
        checks: { database: healthy ? "ok" : "down", paperRenderer: "ok" },
      }),
    } as unknown as HealthService;
    api = await listen(createApp(config, { health }));
  });
  afterAll(() => new Promise<void>((resolve) => api.server.close(() => resolve())));

  it("answers 200 when every check is ok", async () => {
    healthy = true;
    const response = await fetch(`${api.url}/api/health`);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "ok" });
  });

  it("answers 503 when a check is down", async () => {
    healthy = false;
    const response = await fetch(`${api.url}/api/health`);
    expect(response.status).toBe(503);
  });

  it("allows the web origin", async () => {
    const response = await fetch(`${api.url}/api/health`, { method: "OPTIONS" });
    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe(config.webOrigin);
  });
});

describe("RendererClient", () => {
  let fake: { server: Server; url: string };

  beforeAll(async () => {
    const { default: express } = await import("express");
    const app = express();
    app.use(express.json());
    app.get("/health", (_request, response) => void response.json({ status: "ok", renderers: ["fake"] }));
    app.post("/renders", (request, response) => {
      response.json({
        ok: true,
        log: `got ${request.body.files.length} file(s)`,
        artifacts: [{ kind: "html", name: "index.html", mime: "text/html", contentBase64: "PGI+PC9iPg==" }],
      });
    });
    fake = await listen(app);
  });
  afterAll(() => new Promise<void>((resolve) => fake.server.close(() => resolve())));

  it("checks health and renders against the documented shape", async () => {
    const client = new RendererClient(fake.url);
    expect(await client.isHealthy()).toBe(true);
    const result = await client.render({ files: [{ path: "main.tex", contentBase64: "eA==" }] });
    expect(result).toMatchObject({ ok: true, log: "got 1 file(s)" });
  });

  it("reports an unreachable renderer as unhealthy", async () => {
    expect(await new RendererClient("http://127.0.0.1:1").isHealthy()).toBe(false);
  });
});
