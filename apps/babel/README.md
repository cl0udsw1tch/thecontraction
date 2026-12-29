# Babel

A place to write, store and read academic work, written as a mixture of TeX and paragraphs. It replaces Overleaf for one user, day to day. Runs locally with docker compose.

Babel stores and edits; it does not render. Rendering is [tex-editor](../tex-editor/README.md), a separate app that babel calls over HTTP. Nothing here depends on journal.

Status: **scaffold.** The services start and report health; the features below are planned in milestones, not built. The plan is `scratch/plans/2026-12-29-babel.md` (git-ignored, local).

## Planned features (first version)

Folders, tags and search; version history; image and file uploads; a reader view. Not in the first version: Overleaf import, multi-user, collaboration. The document format and the rendered output are deliberately undecided; a project is stored as a set of files and babel doesn't look inside them.

## Layout

| Folder | Package | What it is |
| --- | --- | --- |
| `contracts/` | `@thecontraction/babel-contracts` | zod schemas and types shared by web and api |
| `packages/db/` | `@thecontraction/babel-db` | Prisma schema, migrations, client |
| `packages/blobs/` | `@thecontraction/babel-blobs` | Content-addressed file storage (`BlobStore`; filesystem implementation) |
| `services/api/` | `babel-api` | Express 5 REST API under `/api` |
| `services/web/` | `babel-web` | Next.js 16 app using `@thecontraction/ui-components` |

Design rules are in [DESIGN.md](DESIGN.md).

## Run it

```sh
cp apps/babel/.env.example apps/babel/.env     # optional: every value has a working default
npm start babel                                # in the repository root; also starts the paper editor, whose API babel uses
```

| What | Where |
| --- | --- |
| Web | http://localhost:5100 |
| API health | http://localhost:5101/api/health |
| Postgres | localhost:5102 (user `babel`, database `babel`) |
| Paper editor API | http://localhost:5110 |

The API applies pending migrations when it starts. File contents live in the `babel-blobs` volume and the database in `babel-postgres-data`; `docker compose down -v` deletes both.

## Develop

From the repository root (`npm install` once). Packages build to `dist/`, so build them before the services that import them:

```sh
npm run build -w @thecontraction/babel-contracts -w @thecontraction/babel-db -w @thecontraction/babel-blobs
npm start paper-editor
docker compose -f apps/babel/docker-compose.yml up -d babel-postgres
export BABEL_DATABASE_URL=postgresql://babel:babel@localhost:5102/babel
npm run migrate:deploy -w @thecontraction/babel-db
npm run dev -w babel-api      # :5101
npm run dev -w babel-web      # :5100
```

Tests: `npm test -w <package>`. The database tests need a migrated Postgres and are skipped unless `BABEL_TEST_DATABASE_URL` is set. Schema changes: edit `packages/db/prisma/schema.prisma`, then `npm run migrate:dev -w @thecontraction/babel-db -- --name <what>` (it asks for a name interactively if you omit `--name`).

## Configuration

All variables are in [.env.example](.env.example). Names are `BABEL_*`.
