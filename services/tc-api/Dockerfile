# Build context: repo root
FROM node:22-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
COPY openapi-contracts/package.json openapi-contracts/
COPY services/tc-api/package.json services/tc-api/
COPY services/tc-web/package.json services/tc-web/
COPY services/tc-render/lambda/package.json services/tc-render/lambda/
RUN npm ci -w tc-api -w @thecontraction/openapi-contracts
COPY openapi-contracts openapi-contracts
COPY services/tc-api services/tc-api
RUN npm run build -w @thecontraction/openapi-contracts
WORKDIR /app/services/tc-api

FROM base AS dev
CMD ["npm", "run", "dev"]

# Migrations are a deploy step: run `npm run db:deploy:migration` in this image before starting it.
FROM base AS prod
RUN npm run build
CMD ["npm", "run", "start"]
