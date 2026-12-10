import 'dotenv/config';

import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed-e2e.ts',
  },
  datasource: {
    url: env('E2E_DATABASE_URL'),
  },
});
