# Build context is the repository root (see apps/paper-renderer/docker-compose.yml).
FROM node:22-slim AS manifests
WORKDIR /repo
COPY package.json package-lock.json ./
COPY apps ./apps
COPY packages ./packages
RUN find apps packages -type f ! -name package.json -delete

FROM node:22-slim AS runtime
WORKDIR /repo
COPY --from=manifests /repo ./
RUN npm ci --workspace=paper-renderer-api --include-workspace-root
COPY apps/paper-renderer/services/api ./apps/paper-renderer/services/api
RUN npm run build -w paper-renderer-api

ENV NODE_ENV=production
EXPOSE 5110
CMD ["node", "apps/paper-renderer/services/api/dist/main.js"]
