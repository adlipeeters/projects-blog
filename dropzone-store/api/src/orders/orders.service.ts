import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma.service.js';
import { planCheckout, type LockedVariant } from './checkout.js';

const ORDER_SELECT = {
  id: true,
  status: true,
  paymentStatus: true,
  totalCents: true,
  createdAt: true,
  lines: {
    orderBy: { variantId: 'asc' },
    select: { sku: true, productName: true, quantity: true, unitPriceCents: true },
  },
} satisfies Prisma.OrderSelect;

export type OrderView = Prisma.OrderGetPayload<{ select: typeof ORDER_SELECT }>;

@Injectable()
export class OrdersService {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  /**
   * Places an order from the customer's cart. Returns `replayed: true` when this idempotency key
   * already produced an order, so a retried request never creates a second one.
   */
  async place(
    customerId: string,
    idempotencyKey: string,
  ): Promise<{ order: OrderView; replayed: boolean }> {
    const existing = await this.findByKey(customerId, idempotencyKey);
    if (existing) return { order: existing, replayed: true };

    try {
      const order = await this.db.$transaction(async (tx) => {
        const cart = await tx.cartItem.findMany({
          where: { customerId },
          select: { variantId: true, quantity: true },
        });
        const ids = cart.map((c) => c.variantId);

        // Lock in id order so two checkouts touching the same variants cannot deadlock.
        const locked = ids.length
          ? await tx.$queryRaw<LockedVariant[]>`
              SELECT v.id, v.sku, p.name AS "productName", v.price_cents AS "priceCents", v.stock
              FROM variant v JOIN product p ON p.id = v.product_id
              WHERE v.id = ANY(${ids}::int[])
              ORDER BY v.id
              FOR UPDATE OF v`
          : [];

        const plan = planCheckout(cart, locked);
        if (!plan.ok) {
          throw new ConflictException(
            plan.reason === 'empty_cart'
              ? { reason: plan.reason }
              : { reason: plan.reason, skus: plan.skus },
          );
        }

        for (const line of plan.lines) {
          await tx.variant.update({
            where: { id: line.variantId },
            data: { stock: { decrement: line.quantity } },
          });
        }

        // Payment is a stub that always approves (spec section 2).
        const created = await tx.order.create({
          data: {
            customerId,
            idempotencyKey,
            totalCents: plan.totalCents,
            lines: { create: plan.lines },
          },
          select: ORDER_SELECT,
        });
        await tx.cartItem.deleteMany({ where: { customerId } });
        return created;
      });
      return { order, replayed: false };
    } catch (error) {
      // Two requests with the same key raced past the first lookup: the unique constraint let
      // exactly one commit. Return that one.
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        const winner = await this.findByKey(customerId, idempotencyKey);
        if (winner) return { order: winner, replayed: true };
      }
      throw error;
    }
  }

  list(customerId: string) {
    return this.db.order.findMany({
      where: { customerId },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: ORDER_SELECT,
    });
  }

  async get(customerId: string, id: string) {
    // Someone else's order and a missing order look the same from outside.
    const order = await this.db.order.findFirst({
      where: { id, customerId },
      select: ORDER_SELECT,
    });
    if (!order) throw new NotFoundException();
    return order;
  }

  private findByKey(customerId: string, idempotencyKey: string) {
    return this.db.order.findUnique({
      where: { customerId_idempotencyKey: { customerId, idempotencyKey } },
      select: ORDER_SELECT,
    });
  }
}
