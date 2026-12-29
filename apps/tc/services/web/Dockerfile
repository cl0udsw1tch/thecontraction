# Build context is the repository root (see apps/tc/docker-compose.yml).
FROM node:22-slim AS manifests
WORKDIR /repo
COPY package.json package-lock.json ./
COPY apps ./apps
COPY packages ./packages
RUN find apps packages -type f ! -name package.json -delete

FROM node:22-slim AS runtime
WORKDIR /repo
COPY --from=manifests /repo ./
RUN npm ci --workspace=tc-web --include-workspace-root
COPY packages/ui-components ./packages/ui-components
COPY apps/tc ./apps/tc
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build -w tc-web

ENV NODE_ENV=production
EXPOSE 5000
CMD ["npm", "run", "start", "-w", "tc-web"]
