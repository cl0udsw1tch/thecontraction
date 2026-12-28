# journal-api design

## Folder structure

Code is grouped by feature first, then by layer. Each feature is a module under `src/modules/`, with one file per
layer:

```text
src/
├── modules/
│   ├── articles/
│   │   ├── endpoints.ts    routes: method, path, schemas, hooks
│   │   ├── controller.ts   request handlers
│   │   ├── service.ts      business logic
│   │   └── repository.ts   data access
│   └── auth/
│       └── ...same four files
├── plugins/
│   └── auth.ts         requireAuth: used by every module, so it belongs to none
├── db/                 Prisma client
├── lib/                clients and helpers shared across modules (AWS, render trigger)
├── generated/          Prisma output; never edited by hand
├── types/              type augmentation (Fastify request)
├── env.ts              validated environment
└── server.ts           builds the app and registers each module's endpoints
```

A module only needs the files it uses. A new feature gets its own module rather than being added to an
existing one.

## Layers

Within a module, each layer calls only the one below it: endpoints → controller → service → repository.

- **endpoints**: a Fastify plugin that declares the module's routes. Each route gives the method, path, request
  and response schemas, hooks such as `requireAuth`, and the controller function that handles it. No logic.
- **controller**: one function per route. Reads the validated request, calls the service, and turns the result
  into a status code and body. Knows HTTP, not the database.
- **service**: business rules and orchestration, such as triggering renders and marking failures. Returns a
  result object (success with data, or an error with a status code) instead of throwing for expected failures.
  Knows nothing about HTTP requests or Prisma.
- **repository**: the only layer that touches Prisma, S3 or the filesystem. Returns plain objects typed with
  the contract types.

## Calls between modules

- Only services call across a module boundary, and only into the other module's service. Never import another
  module's repository, controller or endpoints. This keeps each module's rules from being bypassed.
- Dependencies between modules go one way. If two services would need each other, move the shared part into a
  new module that both depend on.

## Schemas and types

Request and response schemas come from the `@thecontraction/journal-contracts` workspace package (`apps/journal/contracts`), which is the source of truth
for the API contract. Import them directly from there; do not add per-module `schema.ts` re-export files.
After changing a schema, run `npm run contracts:generate` from the repo root to update the spec and the web
client.

## Tests

Tests live in `tests/` and call the app through `buildApp()` and `app.inject`, so they cover every layer.
Run them with `scripts/journal-api-test.sh`.
