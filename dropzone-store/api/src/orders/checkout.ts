// The stock decision at checkout, kept free of the database so it can be tested directly.
// The service locks the variant rows first, then asks this function what to do.

export interface CartLine {
  variantId: number;
  quantity: number;
}

export interface LockedVariant {
  id: number;
  sku: string;
  productName: string;
  priceCents: number;
  stock: number;
}

export interface PlannedLine {
  variantId: number;
  sku: string;
  productName: string;
  quantity: number;
  unitPriceCents: number;
}

export type CheckoutPlan =
  | { ok: true; lines: PlannedLine[]; totalCents: number }
  | { ok: false; reason: 'empty_cart' }
  | { ok: false; reason: 'insufficient_stock'; skus: string[] };

export function planCheckout(cart: CartLine[], variants: LockedVariant[]): CheckoutPlan {
  if (cart.length === 0) return { ok: false, reason: 'empty_cart' };

  const byId = new Map(variants.map((v) => [v.id, v]));
  const lines: PlannedLine[] = [];
  const short: string[] = [];

  for (const item of cart) {
    const variant = byId.get(item.variantId);
    if (!variant || variant.stock < item.quantity) {
      short.push(variant?.sku ?? `variant-${item.variantId}`);
      continue;
    }
    lines.push({
      variantId: variant.id,
      sku: variant.sku,
      productName: variant.productName,
      quantity: item.quantity,
      unitPriceCents: variant.priceCents,
    });
  }

  if (short.length > 0) return { ok: false, reason: 'insufficient_stock', skus: short };
  const totalCents = lines.reduce((sum, l) => sum + l.unitPriceCents * l.quantity, 0);
  return { ok: true, lines, totalCents };
}
