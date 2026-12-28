set -a
source .env
export DATABASE_URL=postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@localhost:${POSTGRES_PORT}/${POSTGRES_DB}
set +a

(cd apps/journal/services/api && npx prisma migrate reset)
