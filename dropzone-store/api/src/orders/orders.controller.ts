import {
  BadRequestException,
  Controller,
  Get,
  Headers,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { CustomerGuard, CustomerId } from '../auth/customer.guard.js';
import { OrdersService } from './orders.service.js';

const IDEMPOTENCY_KEY = /^[A-Za-z0-9_-]{8,100}$/;

@Controller('orders')
@UseGuards(CustomerGuard)
export class OrdersController {
  constructor(@Inject(OrdersService) private readonly orders: OrdersService) {}

  @Post()
  async place(
    @CustomerId() customerId: string,
    @Headers('idempotency-key') key: string | undefined,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    if (!key || !IDEMPOTENCY_KEY.test(key)) {
      throw new BadRequestException(
        'Idempotency-Key header required (8 to 100 of A-Z a-z 0-9 _ -)',
      );
    }
    const { order, replayed } = await this.orders.place(customerId, key);
    reply.status(replayed ? 200 : 201);
    return order;
  }

  @Get()
  list(@CustomerId() customerId: string) {
    return this.orders.list(customerId);
  }

  @Get(':id')
  get(@CustomerId() customerId: string, @Param('id', ParseUUIDPipe) id: string) {
    return this.orders.get(customerId, id);
  }
}
