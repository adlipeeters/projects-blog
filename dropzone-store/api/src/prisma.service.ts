import { readFileSync } from 'node:fs';
import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.js';
import { CONFIG, type Config } from './config.js';

// One pg pool per task, owned by Prisma's adapter. Pool size times task count is the number
// that article 5 ("scaling out broke the database") is about.
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor(@Inject(CONFIG) config: Config) {
    super({
      adapter: new PrismaPg({
        host: config.DB_HOST,
        port: config.DB_PORT,
        database: config.DB_NAME,
        user: config.DB_USER,
        password: config.DB_PASSWORD,
        max: config.DB_POOL_MAX,
        ssl:
          config.DB_SSL === 'verify'
            ? { rejectUnauthorized: true, ca: readFileSync(config.DB_CA_FILE, 'utf8') }
            : false,
      }),
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
