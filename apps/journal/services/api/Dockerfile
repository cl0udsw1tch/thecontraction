# Build context is the repository root (see apps/journal/docker-compose.yml).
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
RUN npm ci --workspace=journal-api --workspace=@thecontraction/paper-contracts --workspace=@thecontraction/auth --workspace=@thecontraction/file-store --workspace=@thecontraction/journal-contracts --include-workspace-root
COPY packages/paper-contracts ./packages/paper-contracts
COPY packages/auth ./packages/auth
COPY packages/file-store ./packages/file-store
COPY apps/journal/contracts ./apps/journal/contracts
COPY apps/journal/services/api ./apps/journal/services/api
RUN npm run build -w @thecontraction/paper-contracts -w @thecontraction/auth -w @thecontraction/file-store -w @thecontraction/journal-contracts -w journal-api

ENV NODE_ENV=production
EXPOSE 4001
# Apply pending migrations, then start. Migrations are idempotent, so restarts are safe.
CMD ["sh", "-c", "npm run migrate:deploy -w journal-api && node apps/journal/services/api/dist/main.js"]
