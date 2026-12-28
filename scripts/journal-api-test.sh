#!/bin/bash

set -a
source .env
set +a

# Not named POSTGRES_DB: that would change the postgres service config and recreate its container.
TEST_DB="journal_test"


docker compose run --rm \
    -e POSTGRES_DB=${TEST_DB} \
    -e DATABASE_URL=postgresql://${POSTGRES_USER}:${POSTGRES_PASSWORD}@postgres:${POSTGRES_PORT}/${TEST_DB} \
    -e JOURNAL_RENDER_ENDPOINT=${JOURNAL_RENDER_ENDPOINT:-http://journal-render:4000/} \
    journal-api npm run test --reporter=verbose
