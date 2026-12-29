# TC

The landing page of The Contraction: one page with a link to each app that people can open. It has no API, database or login.

It only links. Every app keeps its own address and runs without this one, and nothing passes through here.

| Folder | Package | What it is |
| --- | --- | --- |
| `services/web/` | `tc-web` | Next.js 16 app using `@thecontraction/ui-components` for its colours |

## Run it

From the repository root (`npm install` once): `npm start tc`, then open http://localhost:5000. `npm start` alone starts every app it can. It runs the code in the repository, so edits show up by themselves; `npm start -- --build tc` builds the image and runs that instead.

Tests: `npm test -w tc-web`.

## The apps it links to

The list is in [`services/web/src/apps.ts`](services/web/src/apps.ts). Addresses are settings, read when the page is opened:

| Setting | Locally |
| --- | --- |
| `TC_JOURNAL_URL` | http://localhost:4000 (whatever journal's `JOURNAL_WEB_PORT` is) |
| `TC_BABEL_URL` | http://localhost:5100 |
| `TC_QUANT_URL` | http://localhost:5130 |

An app without an address isn't shown, so a public copy can leave out private apps. The local addresses are only assumed by `npm run dev` and the compose files; anywhere else, set them. The paper editor isn't listed: it has no page of its own.
