# Auth

Logging in with Auth0, for the apps of this repository. Two entry points, so that an API doesn't need Next.js and a web app doesn't need the token check:

| Entry | For | What it does |
| --- | --- | --- |
| `@thecontraction/auth/web` | the Next.js apps | `createWebLogin()`: the `proxy` that serves `/auth/login`, `/auth/callback` and `/auth/logout`, keeps the session and guards pages; and `authorization()`, the header to call the API with |
| `@thecontraction/auth/api` | their APIs | `createIdentifyCaller()`: checks an access token and tells `nobody`, `stranger` or `allowed`, then with the user's ID |

- **Tokens.** Logging in gives an ID, an access and a refresh token. Auth0's SDK keeps them in an encrypted `HttpOnly` cookie of the web app, so there is no session store. The browser can't read them.
- **Who may do what is decided by the API**, on every request. The proxy only leads people to the login page.
- **One login for every app**: they are applications of the same Auth0 tenant, each with an API of its own. A token for one API is refused by the others. Logging out ends the session of that app and of Auth0; other apps stay logged in until theirs ends.
- **Refresh tokens don't rotate.** Requests made at the same time refresh at the same time, and with rotation all but one would be logged out.
- A web app needs a page at `/login-problem` and, because its proxy reads request bodies, `experimental.proxyClientMaxBodySize` above the largest upload its API takes: a longer body is cut off, not refused.

Variables, where `<APP>` is `JOURNAL` or `BABEL`:

| Variable | Read by |
| --- | --- |
| `<APP>_AUTH0_DOMAIN`, `<APP>_AUTH0_AUDIENCE` | web and API |
| `<APP>_AUTH0_CLIENT_ID`, `<APP>_AUTH0_CLIENT_SECRET`, `<APP>_SESSION_SECRET` (`openssl rand -hex 32`), `<APP>_WEB_URL` | web |
| `JOURNAL_USER_IDS`, `BABEL_USER_IDS` (separated by commas) | API |

With none of them set, an app runs and nobody can log in.

In Auth0, each app has a Regular Web Application (callback `<web url>/auth/callback`, logout `<web url>`, refresh token rotation off) and an API (offline access on, token lifetime an hour) that the application is given user access to.
