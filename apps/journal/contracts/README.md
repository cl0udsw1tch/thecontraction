# apps/journal/contracts

Single source of truth for The Contraction API contracts.

## Intended ownership
- Zod schemas (auth/articles/etc.)
- OpenAPI export (`openapi.json`)
- Generated typed client/types for `journal-web`

## Status
Scaffolded during refactor planning/initial migration. `journal-api` and `journal-web` still contain local schema/client generation and should be migrated to consume this package.
