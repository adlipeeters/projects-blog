import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service.js';

@Injectable()
export class CartService {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  async get(customerId: string) {
    const rows = await this.db.cartItem.findMany({
      where: { customerId },
      orderBy: { variantId: 'asc' },
      select: {
        quantity: true,
        variant: {
          select: {
            id: true,
            sku: true,
            size: true,
            colour: true,
            priceCents: true,
            stock: true,
            product: { select: { slug: true, name: true } },
          },
        },
      },
    });
    const items = rows.map((r) => ({
      variantId: r.variant.id,
      sku: r.variant.sku,
      productSlug: r.variant.product.slug,
      productName: r.variant.product.name,
      size: r.variant.size,
      colour: r.variant.colour,
      unitPriceCents: r.variant.priceCents,
      quantity: r.quantity,
      available: r.variant.stock >= r.quantity,
    }));
    const totalCents = items.reduce((sum, i) => sum + i.unitPriceCents * i.quantity, 0);
    return { items, totalCents };
  }

  // Stock is not reserved by the cart. Checkout is the only place stock changes.
  async setQuantity(customerId: string, variantId: number, quantity: number) {
    if (quantity === 0) {
      await this.db.cartItem.deleteMany({ where: { customerId, variantId } });
      return this.get(customerId);
    }
    const exists = await this.db.variant.count({ where: { id: variantId } });
    if (!exists) throw new NotFoundException('variant not found');
    await this.db.cartItem.upsert({
      where: { customerId_variantId: { customerId, variantId } },
      create: { customerId, variantId, quantity },
      update: { quantity },
    });
    return this.get(customerId);
  }
}
