# Build context: repo root
FROM node:22-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/journal/contracts/package.json apps/journal/contracts/
COPY apps/journal/services/api/package.json apps/journal/services/api/
COPY apps/journal/services/web/package.json apps/journal/services/web/
COPY apps/journal/services/render/lambda/package.json apps/journal/services/render/lambda/
COPY apps/quant/services/web/package.json apps/quant/services/web/
COPY packages/ui-components/package.json packages/ui-components/
RUN npm ci -w journal-api -w @thecontraction/journal-contracts
COPY apps/journal/contracts apps/journal/contracts
COPY apps/journal/services/api apps/journal/services/api
RUN npm run build -w @thecontraction/journal-contracts
WORKDIR /app/apps/journal/services/api

FROM base AS dev
CMD ["npm", "run", "dev"]

# Migrations are a deploy step: run `npm run db:deploy:migration` in this image before starting it.
FROM base AS prod
RUN npm run build
CMD ["npm", "run", "start"]
