# Paper editor design

## Boundaries

- Independent of every other app. Clients keep their own copy of the HTTP protocol (documented in the README); none of them imports code from here except the contracts, and this app imports nothing from them.
- It stores papers and their images. An app that shows papers keeps only a paper's id, plus whatever is its own (folders, search).
- It doesn't know which apps exist. A paper lists app names, and each app asks for its own.

## The document format

[`packages/paper-contracts`](../../packages/paper-contracts/README.md) defines what a paper is. It is a package, not a `contracts/` folder of this app, because other apps and packages use it too; an app's own `contracts/` is only for its own services.

## The editor and the page readers see

Both are packages outside this app, so any app can use them with only the contracts: [`packages/paper-editor-ui`](../../packages/paper-editor-ui/README.md) edits a paper, [`packages/paper-reader`](../../packages/paper-reader/README.md) displays it. Neither calls this API: the app around them does.

## paper-editor-api

```
prisma/                                  the schema and its migrations
src/main.ts, config.ts, database.ts      startup
src/app.ts                               builds the Express app from a database and a file store
src/errors.ts                            ApiError, request parsing, the error handler
src/modules/<feature>/<feature>-endpoints.ts     HTTP: parse the request, call the service, answer
src/modules/<feature>/<feature>-service.ts       the rules
src/modules/<feature>/<feature>-repository.ts    the database, and nothing else
```

- Within a module, calls go one layer down. Modules are `health` (endpoints only), `papers` and `images`.
- **Saving.** A save names the revision it started from and is one `UPDATE ... WHERE revision = ?`, so it can never overwrite a newer one. `apps` is beside the document, and changing it leaves the revision alone.
- **Owners.** A paper has one owner, which never changes. The API trusts the app that calls it: `?owner=` on any address of a paper is checked in one place, in front of all of them.
- **Publishing** copies the document to `publishedDocument` in one statement, so edits never show to readers and there is one home for both versions. Which papers are public is up to the app.
- The document is stored whole, as `json`. `title`, `authors` and `tags` are copied into columns on every save so that listing doesn't read documents; the document is the truth.
- A paper with broken references or missing images still saves. Only one that breaks the schema is refused.
- A new `schemaVersion` needs an upgrade in `PapersService.get` and `getPublished`.
- **Images** are files, as `<paperId>/<name>` in the [file store](../../packages/file-store/README.md): a folder locally, S3 on AWS. Postgres has a row for each, with its type. The file is written before its row and deleted after it, so a row always has its file; a failure in between only leaves an unused file. Their names hold a hash of the content, so a name never means another image and can be cached for good. Unused ones stay until the paper is deleted, because undo can bring them back.
- **Access.** There is no login, so the API is only bound to 127.0.0.1 and browsers never call it: an app's server does, after its own login check. It sends no CORS headers, and every request that changes something needs a content type or method that a web page can't send without them. This must be revisited before it is deployed.
- SVGs are served with a policy that stops scripts in them.

Later: PDF, version history (one more table).
