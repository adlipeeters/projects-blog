import { describe, expect, it } from 'vitest';
import { planCheckout, type LockedVariant } from '../src/orders/checkout.js';

const variant = (id: number, stock: number, priceCents = 1000): LockedVariant => ({
  id,
  sku: `SKU-${id}`,
  productName: `Product ${id}`,
  priceCents,
  stock,
});

describe('planCheckout', () => {
  it('refuses an empty cart', () => {
    expect(planCheckout([], [])).toEqual({ ok: false, reason: 'empty_cart' });
  });

  it('prices every line from the locked rows', () => {
    const plan = planCheckout(
      [
        { variantId: 1, quantity: 2 },
        { variantId: 2, quantity: 1 },
      ],
      [variant(1, 5, 1500), variant(2, 1, 9900)],
    );
    expect(plan).toMatchObject({ ok: true, totalCents: 2 * 1500 + 9900 });
  });

  it('names every short line, not just the first', () => {
    const plan = planCheckout(
      [
        { variantId: 1, quantity: 3 },
        { variantId: 2, quantity: 1 },
        { variantId: 3, quantity: 1 },
      ],
      [variant(1, 2), variant(2, 0), variant(3, 1)],
    );
    expect(plan).toEqual({ ok: false, reason: 'insufficient_stock', skus: ['SKU-1', 'SKU-2'] });
  });

  it('treats a variant that vanished as out of stock', () => {
    expect(planCheckout([{ variantId: 9, quantity: 1 }], [])).toEqual({
      ok: false,
      reason: 'insufficient_stock',
      skus: ['variant-9'],
    });
  });

  it('sells the last unit', () => {
    expect(planCheckout([{ variantId: 1, quantity: 1 }], [variant(1, 1)])).toMatchObject({
      ok: true,
    });
  });
});
