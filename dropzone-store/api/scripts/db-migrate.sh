#!/bin/sh
# One-off ECS task (make db-migrate): apply the committed migrations, then seed the catalog if the
# database is empty. DB_* come from the task definition; DB_PASSWORD from the RDS-managed secret.
set -eu

PASSWORD=$(node -e 'process.stdout.write(encodeURIComponent(process.env.DB_PASSWORD))')
export DATABASE_URL="postgresql://${DB_USER}:${PASSWORD}@${DB_HOST}:${DB_PORT}/${DB_NAME}?sslmode=verify-full&sslrootcert=certs/global-bundle.pem"

pnpm exec prisma migrate deploy
pnpm exec tsx prisma/seed.ts
