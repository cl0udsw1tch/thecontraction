# Babel design

## Boundaries

- Babel is independent of the other apps. It shares the repo's npm workspace and `packages/ui-components` (web only), nothing else.
- Babel never renders. `babel-api` calls tex-editor's HTTP API (`POST /renders`) and stores the artifacts that come back. `babel-api/src/modules/render/renderer-client.ts` holds babel's own copy of that protocol; no code is imported from tex-editor.
- A project is a set of files. Nothing in the database or the API assumes a document format.

## babel-api structure

Module-first: `src/modules/<feature>/`, each with up to four layers:

```
<feature>-endpoints.ts    HTTP: parse the request, call the controller or service, send the response
<feature>-controller.ts   Translate between HTTP shapes and service calls (when there is something to translate)
<feature>-service.ts      The feature's rules; uses repositories and other modules' services
<feature>-repository.ts   Database access (Prisma) and nothing else
```

Rules:

1. Within a module, calls go one layer down: endpoints → controller → service → repository. A layer with nothing to do is omitted (health has only endpoints and a service), never stubbed.
2. Across modules, only services call, and only into the other module's service. Never another module's repository, controller or endpoints. Module dependencies go one way; if two modules need each other, the shared part becomes its own module.
3. Request and response shapes come from `@thecontraction/babel-contracts`, imported directly; no per-module copies.
4. `app.ts` builds the Express app from services passed in; `main.ts` is the only place that reads configuration and constructs real dependencies. That keeps tests free of a database or network.
5. Only `repository` files import from `@thecontraction/babel-db`, except for types and `health` (which pings the database).

Planned modules: `health`, `auth`, `folders`, `tags`, `projects`, `files`, `revisions`, `render`, `search`.

## Data

- Prisma schema in `packages/db/prisma/schema.prisma`; one migration history in `packages/db/prisma/migrations/`. The generated client is git-ignored and rebuilt by `npm run build -w @thecontraction/babel-db`.
- File contents are **not** in Postgres. They are blobs in a `BlobStore`, keyed by sha-256; the `Blob`, `ProjectFile`, `RevisionEntry` and `Artifact` rows point at them. A revision is a manifest of `(path, blob)` pairs, so snapshots cost almost nothing and restoring one rewrites the working tree.
- Full-text search reads `FileIndex.search`, a `tsvector` the application writes when a text file is saved. Prisma can't write `tsvector`, so that column is read and written with raw SQL; its GIN index is declared in the schema.
- Rendering is recorded as a `RenderRun` for one revision, with `Artifact`s. There is no queue: the API calls the renderer in the background and marks runs left `running` by a crash as failed when it starts.

## babel-web

Next.js app router, `@thecontraction/ui-components` for components and tokens (`palette-reset.css` removes Tailwind's default palette; use the semantic tokens). Server components call `babel-api` using `BABEL_API_URL`; browser code uses the public API origin. Embedding tex-editor for previews and the reader view is through its `/embed` iframe (see its README).
