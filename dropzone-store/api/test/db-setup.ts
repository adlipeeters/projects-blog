import { execSync } from 'node:child_process';
import pg from 'pg';

// Recreates the dropzone_test database, applies the committed migrations and seeds the catalog.
export const TEST_DB_URL = 'postgresql://dropzone:dropzone@localhost:5433/dropzone_test';

export default async function setup(): Promise<void> {
  const admin = new pg.Client({
    connectionString: 'postgresql://dropzone:dropzone@localhost:5433/dropzone',
  });
  await admin.connect();
  await admin.query('DROP DATABASE IF EXISTS dropzone_test WITH (FORCE)');
  await admin.query('CREATE DATABASE dropzone_test');
  await admin.end();
  const env = { ...process.env, DATABASE_URL: TEST_DB_URL };
  execSync('pnpm exec prisma migrate deploy', { env, stdio: 'inherit' });
  execSync('pnpm exec tsx prisma/seed.ts', { env, stdio: 'inherit' });
}
