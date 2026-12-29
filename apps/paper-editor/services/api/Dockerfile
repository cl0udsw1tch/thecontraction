# Build context is the repository root (see apps/paper-editor/docker-compose.yml).
FROM node:22-slim AS manifests
WORKDIR /repo
COPY package.json package-lock.json ./
COPY apps ./apps
COPY packages ./packages
# Empty folders go too: otherwise a new folder in any app would install everything again
RUN find apps packages ! -type d ! -name package.json -delete
RUN find apps packages -type d -empty -delete

FROM node:22-slim AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /repo
COPY --from=manifests /repo ./
RUN npm ci --workspace=paper-editor-api --workspace=@thecontraction/paper-contracts --workspace=@thecontraction/file-store --include-workspace-root
COPY packages/paper-contracts ./packages/paper-contracts
COPY packages/file-store ./packages/file-store
COPY apps/paper-editor/services/api ./apps/paper-editor/services/api
RUN npm run build -w @thecontraction/paper-contracts -w @thecontraction/file-store -w paper-editor-api

ENV NODE_ENV=production
EXPOSE 5110
# Apply pending migrations, then start. Migrations are idempotent, so restarts are safe.
CMD ["sh", "-c", "npm run migrate:deploy -w paper-editor-api && node apps/paper-editor/services/api/dist/main.js"]
