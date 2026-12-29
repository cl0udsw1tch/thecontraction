# Build context is the repository root (see apps/babel/docker-compose.yml).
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
RUN npm ci --workspace=babel-web --workspace=@thecontraction/paper-contracts --include-workspace-root
COPY packages ./packages
COPY apps/babel/contracts ./apps/babel/contracts
COPY apps/babel/services/web ./apps/babel/services/web
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build -w @thecontraction/paper-contracts -w @thecontraction/babel-contracts -w babel-web

ENV NODE_ENV=production
EXPOSE 5100
CMD ["npm", "run", "start", "-w", "babel-web"]
