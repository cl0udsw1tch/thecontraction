# Build context: repo root
FROM node:22-slim AS base
WORKDIR /app
COPY package.json package-lock.json ./
COPY openapi-contracts/package.json openapi-contracts/
COPY services/tc-api/package.json services/tc-api/
COPY services/tc-web/package.json services/tc-web/
COPY services/tc-render/lambda/package.json services/tc-render/lambda/
RUN npm ci -w tc-web
COPY openapi-contracts openapi-contracts
COPY services/tc-web services/tc-web
WORKDIR /app/services/tc-web

FROM base AS dev
CMD ["npm", "run", "dev"]

FROM base AS prod
RUN npm run build
CMD ["npm", "run", "start"]
