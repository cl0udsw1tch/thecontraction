# Journal

A personal site for articles and Leetcode solutions. Anybody can read it; only the users listed in `JOURNAL_USER_IDS` write, each their own.

- **Articles**: the newest one large, then the others, filtered by tags (any of the selected ones) and by a search in titles, authors, tags and text. An open article shows one section at a time, with the contents beside it. An article can also be a PDF, shown as its pages.
- **Leetcode**: solutions filtered by difficulty and topic, each with its code and an optional explanation, and a link to the problem.
- **Your writing** (logged in): drafts and published articles. The editor saves as you type; readers see a change only after "Publish changes".

The text of articles and its images are kept by the [paper API](../paper-editor/README.md), a separate app journal calls over HTTP, and are marked for journal only. Journal is not connected to babel.

Not built: a page for adding a PDF article, comments, RSS, statistics, code boxes in articles, a light theme.

## Layout

| Folder | Package | What it is |
| --- | --- | --- |
| `contracts/` | `@thecontraction/journal-contracts` | zod schemas and types shared by web and api |
| `services/api/` | `journal-api` | Express 5 REST API under `/api`, with its Prisma schema and migrations |
| `services/web/` | `journal-web` | Next.js 16 app |
| `infra/` | | Terraform of the previous version. Out of date: don't apply it |

Editing and displaying articles come from `packages/paper-editor-ui` and `packages/paper-reader`. Design rules are in [DESIGN.md](DESIGN.md).

## Run it

```sh
npm install        # in the repository root, once
npm start journal  # also starts the paper API
```

| What | Where |
| --- | --- |
| Web | http://localhost:4000 |
| API health | http://localhost:4001/api/health |
| Postgres | localhost:4002 (user `journal`, database `journal`) |
| Paper API | http://localhost:5110 |

The API applies pending migrations when it starts. Its data is in the `journal-postgres-data` volume, and PDFs are in `data/files`.

To log in, copy `.env.example` to `.env` and fill in the Auth0 settings ([packages/auth](../../packages/auth/README.md) says what to set up in Auth0), then run `npm start -- --restart journal`. Without them journal runs for readers only. The login is shared with babel.

## Develop

`npm start` runs the code in the repository in Docker: an edit in the app or a package shows up by itself. Three changes need `npm start -- --restart journal`: a dependency (after `npm install`), a database migration and `.env`.

Development servers read the packages from their source. Type checks and builds read their `dist/`, so after changing one: `npm run build -w @thecontraction/paper-contracts -w @thecontraction/auth -w @thecontraction/file-store -w @thecontraction/journal-contracts`.

Tests: `npm test -w <package>`. Those of `journal-api` need Postgres and are skipped unless `JOURNAL_TEST_DATABASE_URL` points at a migrated database; **they empty it**. Schema changes: edit `services/api/prisma/schema.prisma`, then `npm run migrate:dev -w journal-api -- --name <what>`.

## Configuration

All variables are in [.env.example](.env.example). Names are `JOURNAL_*`. The name, email address and time zone of the owner are in `services/web/src/lib/site.ts`.
