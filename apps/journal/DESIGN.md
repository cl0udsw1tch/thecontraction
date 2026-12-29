# Journal design

## Boundaries

- The paper API keeps the text being written and its images. Journal keeps what it adds (address, summary, formula, dates) and the version readers see.
- `journal-api/src/paper-editor-client.ts` holds journal's own copy of the paper API's HTTP protocol. Papers it makes are marked `apps: ["journal"]`. Shared code comes only from packages.

## Requests

```
browser -> journal-web (/api/* is passed on) -> journal-api -> paper API, Postgres, file store
```

- The browser only talks to journal-web, at its own address. Neither API sends CORS headers.
- journal-api decides who may do what, route by route, with `requireOwner`. Pages for the owner lead to the login page when it answers 401; hiding a link is never the protection.

## Publishing

- Publishing copies the paper into the article's row, with its title, tags, beginning, searchable text and the images it uses. Readers only ever get this copy, so writing can't show through.
- Readers can load only the images of the published copy.
- An address is given at the first publication and never changes; nor does the date. Both stay when an article is taken down.
- The summary and the formula for the list are journal's own, so they show at once.
- Only a draft can be deleted.

## Logging in

- One account, no sign-up. The password is set from the command line and stored as a scrypt hash. A session is a random token in an `HttpOnly`, `SameSite=Lax` cookie for 30 days; the database holds only its hash.
- After five wrong passwords each further one makes everybody wait longer, up to a minute. Somebody who keeps guessing can therefore also keep the owner from logging in; existing sessions go on working. The count is in memory: it assumes one API process.

## journal-api structure

Module-first: `src/modules/<feature>/<feature>-{endpoints,service,repository}.ts`.

1. Within a module, calls go one layer down: endpoints, service, repository. A layer with nothing to do is omitted.
2. Modules: `access` (login), `writing` (the owner's side of articles), `articles` (the readers' side; its repository only finds what is published), `solutions`, `health`. Other modules use `access` only through `requireOwner`.
3. Request and response shapes come from `@thecontraction/journal-contracts`, imported directly.
4. `app.ts` builds the app from its dependencies; `main.ts` is the only place that reads configuration.
5. PDFs and their page images are in the [file store](../../packages/file-store/README.md) under the article's id.

## journal-web

- Pages read data on the server. After a change the page calls `router.refresh()`.
- What a list shows (search, tags, level) is in its address, so Back returns to it.
- `px-reading` (15% at each side) is for articles, `px-tool` (24px) for everything else; both are 16px on phones. An article's page has 10% inside. Formulas never scroll: `FitEquations` makes them fit.
