# Paper editor

The backend of the paper editor: it stores papers and their images. The editor itself is a package, [`packages/paper-editor-ui`](../../packages/paper-editor-ui/README.md), which any app can use, and [`packages/paper-reader`](../../packages/paper-reader/README.md) displays papers. What a paper is, is defined in [`packages/paper-contracts`](../../packages/paper-contracts/README.md). This app depends on no other app.

Not built yet: PDF and version history. [Babel](../babel/README.md) is the app that uses it.

## Layout

| Folder | Package | What it is |
| --- | --- | --- |
| `services/api/` | `paper-editor-api` | Express 5 and Postgres. Stores papers and images |

Design rules are in [DESIGN.md](DESIGN.md).

## Run it

From the repository root (`npm install` once):

```sh
npm start paper-editor
```

API on http://localhost:5110, Postgres on localhost:5112. Papers live in the `paper-editor-postgres-data` volume; `docker compose down -v` deletes them. Images are files in `apps/paper-editor/data/images/` (git-ignored; `git clean -x` would delete them).

Where images go is `PAPER_EDITOR_IMAGES`: a folder, or `s3://<bucket>` on AWS. See [`file-store`](../../packages/file-store/README.md).
 Babel uses the same one, so there is only one set of papers.

To write papers, use [babel](../babel/README.md).

## HTTP API

Only for other servers on this machine: there is no login.

| Request | Answer |
| --- | --- |
| `GET /papers?owner=&app=&tag=` | `{ papers: [{ id, revision, publishedRevision, apps, title, authors, tags, createdAt, updatedAt }] }`, newest change first. The filters are optional |
| `POST /papers` `{ owner, apps, id?, paper? }` | 201 `{ id, revision, publishedRevision, apps, createdAt, updatedAt }`. Without `paper`, one with an empty section. With an `id` the owner has used before: 200 and that paper, unchanged, so a request sent twice makes one paper |
| `GET /papers/:id` | `{ id, revision, publishedRevision, apps, createdAt, updatedAt, paper }` |
| `PUT /papers/:id` `{ revision, paper }` | `{ revision, updatedAt }`, with the new revision. `revision` in the request is the one the edit started from |
| `PUT /papers/:id/published` `{ revision }` | `{ publishedRevision }`. Keeps the current version as the published one, if it is still at `revision` |
| `GET /papers/:id/published` | `{ revision, paper }`, the published version. 404 when there is none |
| `PATCH /papers/:id` `{ apps }` | `{ apps }`. The revision stays the same |
| `DELETE /papers/:id` | 204. Also deletes its images |
| `POST /papers/:id/images?name=` | 201 `{ file }`, which a figure keeps. The body is the image: PNG, JPEG, GIF, WebP or SVG, up to 10 MB, with its content type |
| `GET /papers/:id/images/:file` | The image |
| `GET /health` | 200 or 503 `{ status, checks: { database } }` |

`owner` is the id of a user, as the apps know them. Every address of a paper, its images included, takes `?owner=`: a paper of somebody else is then not found. An app that has users must send it, or check whose paper it is itself.

`apps` holds the names of the apps that show the paper, such as `["babel", "journal"]`. `title` is formatted text, as in the document. A paper can be up to 10 MB.

Errors are `{ error, ... }`:

| Status | `error` | Meaning |
| --- | --- | --- |
| 400 | `invalid_paper` | The paper breaks the format; `issues` says where |
| 400 | `invalid_request`, `empty_image` | Something else in the request is wrong |
| 404 | `not_found` | No such paper or image |
| 409 | `id_taken` | Somebody else has a paper with that id |
| 409 | `revision_conflict` | The paper was saved by someone else since; `revision` is the current one |
| 413 | `too_large` | |
| 415 | `unsupported_image` | `accepted` lists the types |

## Develop

`npm start` runs the code in the repository in Docker: an edit in the app or a package shows up by itself, without building an image or restarting anything. After `npm install` or a new migration: `npm start -- --restart paper-editor`. `npm start -- --build paper-editor` builds the image and runs that instead, as it would be deployed.

Tests: `npm test -w paper-editor-api`. Those that need Postgres are skipped unless `PAPER_EDITOR_TEST_DATABASE_URL` points at a migrated database; **they delete every paper in it**. Schema changes: edit `prisma/schema.prisma`, then `npm run migrate:dev -w paper-editor-api -- --name <what>`.

Settings are in [.env.example](.env.example).
