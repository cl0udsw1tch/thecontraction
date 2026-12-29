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
WORKDIR /repo
COPY --from=manifests /repo ./
RUN npm ci --workspace=journal-web --workspace=@thecontraction/paper-contracts --include-workspace-root
COPY packages ./packages
COPY apps/journal/contracts ./apps/journal/contracts
COPY apps/journal/services/web ./apps/journal/services/web
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build -w @thecontraction/paper-contracts -w @thecontraction/journal-contracts -w journal-web

ENV NODE_ENV=production
EXPOSE 4000
CMD ["npm", "run", "start", "-w", "journal-web"]
