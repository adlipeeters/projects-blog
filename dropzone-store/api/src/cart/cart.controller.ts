import { Body, Controller, Get, Inject, Param, ParseIntPipe, Put, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { CustomerGuard, CustomerId } from '../auth/customer.guard.js';
import { ZodPipe } from '../common/zod.pipe.js';
import { CartService } from './cart.service.js';

export const MAX_QUANTITY = 10;
const SetQuantity = z.object({ quantity: z.number().int().min(0).max(MAX_QUANTITY) });

@Controller('cart')
@UseGuards(CustomerGuard)
export class CartController {
  constructor(@Inject(CartService) private readonly cart: CartService) {}

  @Get()
  get(@CustomerId() customerId: string) {
    return this.cart.get(customerId);
  }

  @Put('items/:variantId')
  set(
    @CustomerId() customerId: string,
    @Param('variantId', ParseIntPipe) variantId: number,
    @Body(new ZodPipe(SetQuantity)) body: z.infer<typeof SetQuantity>,
  ) {
    return this.cart.setQuantity(customerId, variantId, body.quantity);
  }
}
