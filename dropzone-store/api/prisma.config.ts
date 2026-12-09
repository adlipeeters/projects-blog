import { defineConfig } from 'prisma/config';

// Migrations run from a laptop or a one-off ECS task with DATABASE_URL set explicitly. The app
// itself builds its connection from DB_* variables (src/config.ts) and never reads this file.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: process.env['DATABASE_URL'] ?? 'postgresql://dropzone:dropzone@localhost:5433/dropzone',
  },
});
