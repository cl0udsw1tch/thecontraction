# TeX editor

Turns a set of files (a paper written in TeX and paragraphs) into readable output. It has an HTTP API for other services and an embeddable web page for other apps' UIs. [Babel](../babel/README.md) is its first user. It depends on no other app.

Status: **scaffold.** The document format and the real output (PDF, HTML or both) are undecided. The only renderer is `placeholder-html`, which shows the text files as plain text so everything around it can be built and tested.

## Layout

| Folder | Package | What it is |
| --- | --- | --- |
| `contracts/` | `@thecontraction/tex-editor-contracts` | The document format of a paper: types, validation, numbering, and a check for broken references. Shared by the editor, the API and any app that imports the editor |
| `services/api/` | `tex-editor-api` | Express 5. `POST /renders`, `GET /health`. Holds the `Renderer` interface and the renderers |
| `services/web/` | `tex-editor-web` | Next.js 16. The `/embed` page, meant to be framed by other apps |

Adding a renderer: see [DESIGN.md](DESIGN.md).

## Run it

```sh
cd apps/tex-editor
docker compose up --build
```

API on http://localhost:5110, web on http://localhost:5111. Babel's compose file includes this one, so `docker compose up` in `apps/babel` starts both.

## HTTP API (provisional)

`GET /health` → `{ "status": "ok", "renderers": ["placeholder-html"] }`

`POST /renders`, JSON, up to `TEX_EDITOR_MAX_REQUEST_MB` (default 64):

```json
{
  "entry": "main.tex",
  "format": "html",
  "renderer": "placeholder-html",
  "files": [{ "path": "main.tex", "contentBase64": "..." }]
}
```

`entry`, `format` and `renderer` are optional. Paths are relative with `/` separators; absolute paths, `..` and empty segments are rejected with 400. The answer:

```json
{
  "ok": true,
  "log": "text a human reads",
  "artifacts": [{ "kind": "html", "name": "index.html", "mime": "text/html; charset=utf-8", "contentBase64": "..." }]
}
```

A document that can't be rendered is still HTTP 200 with `"ok": false` and the reason in `log`. 400 means a bad request (including an unknown `renderer`); 5xx means the renderer itself failed.

## Embedding

Frame `http://localhost:5111/embed` and talk to it with `postMessage`:

| Direction | Message |
| --- | --- |
| embed → host | `{ "source": "tex-editor", "type": "ready" }` |
| host → embed | `{ "source": "tex-editor", "type": "render", "files": [...], "entry"?, "format"?, "renderer"? }` (files as in the HTTP API) |
| embed → host | `{ "source": "tex-editor", "type": "rendered", "ok": true, "log": "..." }` |
| embed → host | `{ "source": "tex-editor", "type": "error", "message": "..." }` |

Security: only `/embed` can be framed, and only by origins listed in `TEX_EDITOR_EMBED_ALLOWED_ORIGINS` (a `frame-ancestors` header set by `src/proxy.ts`). The embed also ignores messages that don't come from its parent window at an allowed origin, and shows the rendered HTML inside a fully sandboxed iframe (no scripts). To embed it from another app, add that app's origin to the variable.

The page keeps no state: the host owns the files and sends them each time.

## Configuration

See [.env.example](.env.example). Names are `TEX_EDITOR_*`.

## Develop

From the repository root: `npm run dev -w tex-editor-api` (:5110), `npm run dev -w tex-editor-web` (:5111), `npm test -w tex-editor-api`.
