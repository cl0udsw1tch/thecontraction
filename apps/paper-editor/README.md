# Paper editor

The backend of the paper editor: it stores papers and their images. The editor itself is a package, [`packages/paper-editor-ui`](../../packages/paper-editor-ui/README.md), which any app can use, and [`packages/paper-reader`](../../packages/paper-reader/README.md) displays papers. What a paper is, is defined in [`packages/paper-contracts`](../../packages/paper-contracts/README.md). This app depends on no other app.

Not built yet: PDF and version history. No app uses the API yet, except the editor's development page.

## Layout

| Folder | Package | What it is |
| --- | --- | --- |
| `services/api/` | `paper-editor-api` | Express 5 and Postgres. Stores papers and images |

Design rules are in [DESIGN.md](DESIGN.md).

## Run it

```sh
cd apps/paper-editor
docker compose up --build
```

API on http://localhost:5110, Postgres on localhost:5112. Papers live in the `paper-editor-postgres-data` volume; `docker compose down -v` deletes them. `npm start paper-editor` in the repository root starts it too. Babel uses the same one, so there is only one set of papers.

To write papers, also run `npm run dev` in `packages/paper-editor-ui` and open http://localhost:5120/papers.html.

## HTTP API

Only for other servers on this machine: there is no login.

| Request | Answer |
| --- | --- |
| `GET /papers?app=&tag=` | `{ papers: [{ id, revision, apps, title, authors, tags, createdAt, updatedAt }] }`, newest change first. Both filters are optional |
| `POST /papers` `{ apps, paper? }` | 201 `{ id, revision, apps, createdAt, updatedAt }`. Without `paper`, one with an empty section |
| `GET /papers/:id` | `{ id, revision, apps, createdAt, updatedAt, paper }` |
| `PUT /papers/:id` `{ revision, paper }` | `{ revision, updatedAt }`, with the new revision. `revision` in the request is the one the edit started from |
| `PATCH /papers/:id` `{ apps }` | `{ apps }`. The revision stays the same |
| `DELETE /papers/:id` | 204. Also deletes its images |
| `POST /papers/:id/images?name=` | 201 `{ file }`, which a figure keeps. The body is the image: PNG, JPEG, GIF, WebP or SVG, up to 10 MB, with its content type |
| `GET /papers/:id/images/:file` | The image |
| `GET /health` | 200 or 503 `{ status, checks: { database } }` |

`apps` holds the names of the apps that show the paper, such as `["babel", "journal"]`. `title` is formatted text, as in the document. A paper can be up to 10 MB.

Errors are `{ error, ... }`:

| Status | `error` | Meaning |
| --- | --- | --- |
| 400 | `invalid_paper` | The paper breaks the format; `issues` says where |
| 400 | `invalid_request`, `empty_image` | Something else in the request is wrong |
| 404 | `not_found` | No such paper or image |
| 409 | `revision_conflict` | The paper was saved by someone else since; `revision` is the current one |
| 413 | `too_large` | |
| 415 | `unsupported_image` | `accepted` lists the types |

## Develop

From the repository root (`npm install` once):

```sh
npm run build -w @thecontraction/paper-contracts
docker compose -f apps/paper-editor/docker-compose.yml up -d paper-editor-postgres
export PAPER_EDITOR_DATABASE_URL=postgresql://paper_editor:paper_editor@localhost:5112/paper_editor
npm run migrate:deploy -w paper-editor-api
npm run dev -w paper-editor-api      # :5110
```

Tests: `npm test -w paper-editor-api`. Those that need Postgres are skipped unless `PAPER_EDITOR_TEST_DATABASE_URL` points at a migrated database; **they delete every paper in it**. Schema changes: edit `prisma/schema.prisma`, then `npm run migrate:dev -w paper-editor-api -- --name <what>`.

Settings are in [.env.example](.env.example).
