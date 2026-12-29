# Build context is the repository root (see apps/tex-editor/docker-compose.yml).
FROM node:22-slim AS manifests
WORKDIR /repo
COPY package.json package-lock.json ./
COPY apps ./apps
COPY packages ./packages
RUN find apps packages -type f ! -name package.json -delete

FROM node:22-slim AS runtime
WORKDIR /repo
COPY --from=manifests /repo ./
RUN npm ci --workspace=tex-editor-api --include-workspace-root
COPY apps/tex-editor/services/api ./apps/tex-editor/services/api
RUN npm run build -w tex-editor-api

ENV NODE_ENV=production
EXPOSE 5110
CMD ["node", "apps/tex-editor/services/api/dist/main.js"]
