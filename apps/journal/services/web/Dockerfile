# Build context: repo root
FROM node:22-slim AS base
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/journal/contracts/package.json apps/journal/contracts/
COPY apps/journal/services/api/package.json apps/journal/services/api/
COPY apps/journal/services/web/package.json apps/journal/services/web/
COPY apps/journal/services/render/lambda/package.json apps/journal/services/render/lambda/
COPY apps/quant/services/web/package.json apps/quant/services/web/
COPY packages/ui-components/package.json packages/ui-components/
RUN npm ci -w journal-web
COPY apps/journal/contracts apps/journal/contracts
COPY apps/journal/services/web apps/journal/services/web
WORKDIR /app/apps/journal/services/web

FROM base AS dev
CMD ["npm", "run", "dev"]

FROM base AS prod
# The build loads lib/env.ts, which needs these to exist. Placeholders for this step only: the real ones are read at startup
RUN API_URL=http://placeholder.invalid JOURNAL_WEB_PORT=3000 npm run build
CMD ["npm", "run", "start"]
