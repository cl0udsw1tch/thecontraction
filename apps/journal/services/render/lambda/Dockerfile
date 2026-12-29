# Build context: repo root
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/journal/contracts/package.json apps/journal/contracts/
COPY apps/journal/services/api/package.json apps/journal/services/api/
COPY apps/journal/services/web/package.json apps/journal/services/web/
COPY apps/journal/services/render/lambda/package.json apps/journal/services/render/lambda/
COPY apps/quant/services/web/package.json apps/quant/services/web/
COPY packages/ui-components/package.json packages/ui-components/
RUN npm ci -w journal-render
COPY apps/journal/services/render/lambda apps/journal/services/render/lambda
WORKDIR /app/apps/journal/services/render/lambda

FROM build AS dev
CMD ["npm", "run", "dev-render"]

FROM build AS bundle
RUN npm run build

FROM public.ecr.aws/lambda/nodejs:22 AS prod
COPY --from=bundle /app/apps/journal/services/render/lambda/dist/index.js ${LAMBDA_TASK_ROOT}/
CMD ["index.lambdaHandler"]
