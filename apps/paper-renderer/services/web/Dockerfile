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
RUN npm ci --workspace=paper-renderer-web --include-workspace-root
COPY packages/ui ./packages/ui
COPY apps/paper-renderer/services/web ./apps/paper-renderer/services/web
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build -w paper-renderer-web

ENV NODE_ENV=production
EXPOSE 5111
CMD ["npm", "run", "start", "-w", "paper-renderer-web"]
