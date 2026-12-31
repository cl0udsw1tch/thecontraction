# Babel

A place to write, keep and read academic papers, day to day, for one person. It replaces Overleaf. Runs locally with Docker.

- **Library**: papers in folders, filtered by tags (papers that have all the selected ones), with a search in titles, authors, tags and text.
- **New paper**: title, authors, folder and tags, then straight to writing.
- **Reading**: one section at a time, with the contents beside it.
- **Editing**: the paper editor. It saves about a second after you stop typing.

The papers and their images are kept by the [paper editor](../paper-editor/README.md), a separate app babel calls over HTTP. Babel shows those marked for it, and adds the folders and the search.

Not built yet: version history, PDF, import from Overleaf. 

Babel is only for the users listed in `BABEL_USER_IDS`, who log in with Auth0 and see only their own papers and folders. Copy `.env.example` to `.env` and fill in the Auth0 settings ([packages/auth](../../packages/auth/README.md) says what to set up in Auth0), then run `npm start -- --restart babel`. Without them nobody gets in. The login is shared with journal.

## Layout

| Folder | Package | What it is |
| --- | --- | --- |
| `contracts/` | `@thecontraction/babel-contracts` | zod schemas and types shared by web and api |
| `packages/db/` | `@thecontraction/babel-db` | Prisma schema, migrations, client |
| `services/api/` | `babel-api` | Express 5 REST API under `/api` |
| `services/web/` | `babel-web` | Next.js 16 app |

Editing and displaying papers come from `packages/paper-editor-ui` and `packages/paper-reader`. Design rules are in [DESIGN.md](DESIGN.md).

## Run it

```sh
cp apps/babel/.env.example apps/babel/.env     # optional: every value has a working default
npm install                                    # in the repository root, once
npm start babel                                # also starts the paper editor
```

| What | Where |
| --- | --- |
| Web | http://localhost:5100 |
| API health | http://localhost:5101/api/health |
| Postgres | localhost:5102 (user `babel`, database `babel`) |
| Paper editor API | http://localhost:5110 |

The API applies pending migrations when it starts. Folders are in the `babel-postgres-data` volume and papers in the paper editor's.

## Develop

`npm start` runs the code in the repository in Docker: an edit in the app or a package shows up by itself, without building an image or restarting anything. Two changes need `npm start -- --restart babel`: a dependency (after `npm install`) and a database migration.

`npm start -- --build babel` builds the images and runs those instead, as they would be deployed. `npm start babel` goes back.

Development servers read the contracts and `babel-db` from their source. Type checks and builds read their `dist/`, so after changing one: `npm run build -w @thecontraction/paper-contracts -w @thecontraction/babel-contracts -w @thecontraction/babel-db`.

Tests: `npm test -w <package>`. Those of `babel-api` need Postgres and are skipped unless `BABEL_TEST_DATABASE_URL` points at a migrated database; **they empty it**. Schema changes: edit `packages/db/prisma/schema.prisma`, then `npm run migrate:dev -w @thecontraction/babel-db -- --name <what>`.

## Configuration

All variables are in [.env.example](.env.example). Names are `BABEL_*`.
