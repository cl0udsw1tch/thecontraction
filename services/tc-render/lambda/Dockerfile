# Build context: repo root
FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY openapi-contracts/package.json openapi-contracts/
COPY services/tc-api/package.json services/tc-api/
COPY services/tc-web/package.json services/tc-web/
COPY services/tc-render/lambda/package.json services/tc-render/lambda/
RUN npm ci -w tc-render
COPY services/tc-render/lambda services/tc-render/lambda
WORKDIR /app/services/tc-render/lambda

FROM build AS dev
CMD ["npm", "run", "dev-render"]

FROM build AS bundle
RUN npm run build

FROM public.ecr.aws/lambda/nodejs:22 AS prod
COPY --from=bundle /app/services/tc-render/lambda/dist/index.js ${LAMBDA_TASK_ROOT}/
CMD ["index.lambdaHandler"]
