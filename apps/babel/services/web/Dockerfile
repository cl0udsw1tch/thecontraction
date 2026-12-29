# Build context is the repository root (see apps/babel/docker-compose.yml).
FROM node:22-slim AS manifests
WORKDIR /repo
COPY package.json package-lock.json ./
COPY apps ./apps
COPY packages ./packages
RUN find apps packages -type f ! -name package.json -delete

FROM node:22-slim AS runtime
WORKDIR /repo
COPY --from=manifests /repo ./
RUN npm ci --workspace=babel-web --include-workspace-root
COPY packages/ui-components ./packages/ui-components
COPY apps/babel ./apps/babel
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build -w @thecontraction/babel-contracts -w babel-web

ENV NODE_ENV=production
EXPOSE 5100
CMD ["npm", "run", "start", "-w", "babel-web"]
