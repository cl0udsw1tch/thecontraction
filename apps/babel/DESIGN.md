# Babel design

## Boundaries

- Papers and images belong to the paper editor's API. Babel keeps only paper ids, with what it adds: folders and a search index. Titles, authors and tags are always read from there, so there is no second copy to keep in step.
- Babel shows the papers whose `apps` include `babel`, and marks the ones it makes. It has no connection to journal, which is a separate app.
- `babel-api/src/paper-editor-client.ts` holds babel's own copy of the paper editor's HTTP protocol. Shared code comes only from packages: `paper-contracts` (the format), `paper-reader`, `paper-editor-ui`, `ui-components`.

## Requests

```
browser -> babel-web (/api/* is passed on) -> babel-api -> paper-editor-api
```

- The browser only talks to babel-web, at its own address. Neither API sends CORS headers, and every request that changes something needs a method or content type that another web page can't send without them.
- Logging in is Auth0's work, through [packages/auth](../../packages/auth/README.md): babel-web keeps the tokens in its cookie and sends the access token to babel-api. That refuses everybody who isn't in `BABEL_USER_IDS`, on every address but the health check. `src/proxy.ts` only leads people to the login.
- Everybody on the list sees only their own papers and folders. Papers have their owner in the paper editor, which every call names; folders and the search index have an `owner` column. Somebody else's is a 404.
- Opening and saving a paper and its images pass through babel-api unchanged, status codes included: the paper editor checks them.

## babel-api structure

Module-first: `src/modules/<feature>/`, each with up to three layers:

```
<feature>-endpoints.ts    HTTP: parse the request, call the service, send the response
<feature>-service.ts      The feature's rules; uses its repository and other modules' services
<feature>-repository.ts   Database access (Prisma) and nothing else
```

1. Within a module, calls go one layer down. A layer with nothing to do is omitted, never stubbed.
2. Across modules, only services call, and only into the other module's service. Module dependencies go one way: `papers` uses `folders`.
3. Request and response shapes come from `@thecontraction/babel-contracts`, imported directly.
4. `app.ts` builds the app from a database and a paper editor client; `main.ts` is the only place that reads configuration.
5. Only repositories import from `@thecontraction/babel-db`, except for types and `health` (which pings the database).

## Data

- Prisma schema in `packages/db/prisma/schema.prisma`. The generated client is git-ignored and rebuilt by `npm run build -w @thecontraction/babel-db`.
- **Folders** are a tree. Names are unique within one parent for one owner, also at the top (`NULLS NOT DISTINCT`, which only the migration can say). Changes to the tree lock the table, so two moves can't make a loop. Deleting a folder never deletes papers.
- **Search** (`PaperText`) is a copy of each paper's text, made from one revision. A search first reads the papers whose revision is newer than the copy, so it is right wherever a paper was saved, and nothing has to be updated on saving. The table can be emptied at any time; do that in a migration when what is indexed changes. Matching ignores case and accents and finds parts of words; `foldText` in the contracts does this for the API and for highlighting in the page. Formulas aren't searched.

## babel-web

- Pages read data on the server; the editor page opens its paper in the browser, so that it never starts from a page the browser kept from earlier.
- After a change the page calls `router.refresh()`: there is no copy of the library in the browser.
- What the library shows (folder, tags, search, order) is in its address.
- Components and tokens come from `ui-components`; use its semantic colours.
