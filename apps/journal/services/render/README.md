# journal-render

Render pipeline for The Contraction. Compiles TeX/HTML source with unified + rehype-katex and writes rendered HTML to S3, then updates Postgres.

## Runtime modes

### AWS Lambda (prod)
- Entry: `lambda/src/handler.ts` (`lambdaHandler`)
- Trigger: Lambda Function URL (HTTP layer, IAM-auth) called by `journal-api`.
- Handler also accepts direct invoke payloads (`{ "articleId": "..." }`) for compatibility.

### Local dev HTTP server
- Entry: `lambda/src/dev-server.ts`
- Run: `npm run dev-render` (inside `journal-render/lambda`)
- Endpoint: `POST /` with JSON `{ "articleId": "..." }` -> `202 Accepted`
- Used by `journal-api` via `JOURNAL_RENDER_ENDPOINT` (e.g. `http://journal-render:4000/` in docker compose).

Infrastructure lives in `infra/terraform`.
