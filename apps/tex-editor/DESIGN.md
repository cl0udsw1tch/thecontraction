# Paper renderer design

## Boundaries

- Independent of every other app. Clients keep their own copy of the HTTP and `postMessage` protocols (documented in the README); none of them imports code from here, and this app imports nothing from them.
- Stateless. It stores no files and no results; the caller owns both.
- It owns the meaning of a project's files: format, entry file, bibliography, assets. Callers only send files.

## paper-renderer-api

```
src/wire.ts                              zod schemas of the HTTP protocol (the source of truth for the README)
src/config.ts                            PAPER_RENDERER_* environment
src/app.ts                               Express app: /health, POST /renders
src/main.ts                              reads config, builds the renderer registry, listens
src/renderers/renderer.ts                the Renderer interface and its input/output types
src/renderers/<name>-renderer.ts         one file per renderer
src/renderers/registry.ts                the renderers this server offers, by name
```

A **failed document** is a normal result (`ok: false`, reason in `log`), not an exception; only malformed requests (400) and renderer crashes (500) are HTTP errors.

### Adding a renderer

1. Implement `Renderer` in `src/renderers/<name>-renderer.ts` with a unique `name`.
2. Register it in `registry.ts`.
3. Test it through `POST /renders` like `src/app.test.ts`.

A renderer that runs a real TeX engine must: disable shell escape, have no network, enforce a time and memory limit, and work in a throwaway directory per render that is removed afterwards. Choosing the engine (TeX Live is several GB, Tectonic far smaller) is also choosing this app's image; it is separate from babel's for that reason.

## paper-renderer-web

- `/embed` is a client component that receives files by `postMessage`, posts them to its own `/api/renders` route (which forwards to the API), and shows the HTML artifact in a sandboxed iframe.
- `src/proxy.ts` sets `Content-Security-Policy: frame-ancestors` on every response: `'none'` everywhere except `/embed`, which allows `'self'` and the origins in `PAPER_RENDERER_EMBED_ALLOWED_ORIGINS`. The allowed origins are read at request time, so changing them needs a restart, not a rebuild.
- The rendered HTML is untrusted output. It is only ever shown in `<iframe sandbox="">` (no scripts, unique origin).
- When the output becomes PDF, the embed shows it with the browser's PDF viewer in the same kind of sandbox.
