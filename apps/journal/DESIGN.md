# Journal design

## Boundaries

- The paper API keeps the text, both as it is being written and as published, and its images. Journal keeps what it adds (owner, address, summary, formula, dates) and what lists and searches need of the published version.
- `journal-api/src/paper-editor-client.ts` holds journal's own copy of the paper API's HTTP protocol. Papers it makes are marked `apps: ["journal"]`. Shared code comes only from packages.

## Requests

```
browser -> journal-web (/api/* is passed on) -> journal-api -> paper API, Postgres, file store
```

- The browser only talks to journal-web, at its own address. Neither API sends CORS headers.
- journal-api decides who may do what, route by route, with `requireWriter`. `proxy.ts` leads whoever opens a page for writers to the login; hiding a link is never the protection.

## Publishing

- Publishing makes the paper API keep the current version as the published one, then puts its title, tags, beginning, searchable text and images in the article's row. Readers only ever get this version, so writing can't show through. If the second step fails, publishing again puts it right.
- The list and search don't need the paper API; opening an article does.
- Readers can load only the images of the published version.
- An address is given once, whoever writes, at the first publication and never changes; nor does the date. Both stay when an article is taken down.
- The summary and the formula for the list are journal's own, so they show at once.
- Only a draft can be deleted.

## Logging in

- Auth0 does it, through [packages/auth](../../packages/auth/README.md): journal-web keeps the tokens in its cookie and sends the access token to journal-api, which checks it.
- Only the users in `JOURNAL_USER_IDS` may write. Another valid login gets 403.
- Articles and solutions have an owner, the Auth0 ID of who made them. Writers only find their own: anybody else's is a 404. Readers never get the ID.
- Readers never touch Auth0, and the public pages go on working when it is down.

## journal-api structure

Module-first: `src/modules/<feature>/<feature>-{endpoints,service,repository}.ts`.

1. Within a module, calls go one layer down: endpoints, service, repository. A layer with nothing to do is omitted.
2. Modules: `access` (who is asking), `writing` (the writers' side of articles), `articles` (the readers' side; its repository only finds what is published), `solutions`, `health`. Other modules use `access` only through `requireWriter` and `callerId`.
3. Request and response shapes come from `@thecontraction/journal-contracts`, imported directly.
4. `app.ts` builds the app from its dependencies; `main.ts` is the only place that reads configuration.
5. PDFs and their page images are in the [file store](../../packages/file-store/README.md) under the article's id.

## journal-web

- Pages read data on the server. After a change the page calls `router.refresh()`.
- What a list shows (search, tags, level) is in its address, so Back returns to it.
- `px-reading` (15% at each side) is for articles, `px-tool` (24px) for everything else; both are 16px on phones. An article's page has 10% inside. Formulas never scroll: `FitEquations` makes them fit.
