import { Controller, Get, Inject, ServiceUnavailableException } from '@nestjs/common';
import { PrismaService } from '../prisma.service.js';

@Controller('health')
export class HealthController {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  // The ALB target check. It does not touch the database on purpose: a database outage should
  // show up as failed requests, not as every task being pulled from the load balancer at once.
  @Get()
  live() {
    return { status: 'ok' };
  }

  @Get('db')
  async db_() {
    try {
      await this.db.$queryRaw`SELECT 1`;
      return { status: 'ok' };
    } catch {
      throw new ServiceUnavailableException({ status: 'db_unreachable' });
    }
  }
}
