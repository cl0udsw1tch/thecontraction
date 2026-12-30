# Build context is the repository root (see apps/babel/docker-compose.yml).
#
# Stage 1 keeps only package.json files, so `npm ci` works against the root lockfile
# without copying every app's sources, and the install layer is cached until a dependency changes.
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
RUN npm ci --workspace=babel-api --workspace=@thecontraction/paper-contracts --workspace=@thecontraction/auth --include-workspace-root
COPY packages/paper-contracts ./packages/paper-contracts
COPY packages/auth ./packages/auth
COPY apps/babel/contracts ./apps/babel/contracts
COPY apps/babel/packages ./apps/babel/packages
COPY apps/babel/services/api ./apps/babel/services/api
RUN npm run build -w @thecontraction/paper-contracts -w @thecontraction/auth -w @thecontraction/babel-contracts -w @thecontraction/babel-db -w babel-api

ENV NODE_ENV=production
EXPOSE 5101
# Apply pending migrations, then start. Migrations are idempotent, so restarts are safe.
CMD ["sh", "-c", "npm run migrate:deploy -w @thecontraction/babel-db && node apps/babel/services/api/dist/main.js"]
