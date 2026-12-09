import { accessToken } from './auth';

export interface ProductSummary {
  slug: string;
  name: string;
  category: string;
  imageUrl: string;
  fromPriceCents: number;
  inStock: boolean;
}

export interface Variant {
  id: number;
  sku: string;
  size: string;
  colour: string;
  priceCents: number;
  stock: number;
}

export interface Product {
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  category: { slug: string; name: string };
  variants: Variant[];
}

export interface Cart {
  items: {
    variantId: number;
    sku: string;
    productSlug: string;
    productName: string;
    size: string;
    colour: string;
    unitPriceCents: number;
    quantity: number;
    available: boolean;
  }[];
  totalCents: number;
}

export interface Order {
  id: string;
  status: string;
  paymentStatus: string;
  totalCents: number;
  createdAt: string;
  lines: { sku: string; productName: string; quantity: number; unitPriceCents: number }[];
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
  ) {
    super(`API ${status}`);
  }
}

async function call<T>(
  method: string,
  path: string,
  init: { body?: unknown; headers?: Record<string, string> } = {},
): Promise<T> {
  const token = accessToken();
  const res = await fetch(`/api${path}`, {
    method,
    headers: {
      ...(init.body ? { 'content-type': 'application/json' } : {}),
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
    ...(init.body ? { body: JSON.stringify(init.body) } : {}),
  });
  const body: unknown = res.headers.get('content-type')?.includes('json') ? await res.json() : null;
  if (!res.ok) throw new ApiError(res.status, body);
  return body as T;
}

export const api = {
  categories: () => call<{ slug: string; name: string }[]>('GET', '/categories'),
  products: (category?: string, cursor?: number) => {
    const q = new URLSearchParams();
    if (category) q.set('category', category);
    if (cursor) q.set('cursor', String(cursor));
    return call<{ items: ProductSummary[]; nextCursor: number | null }>('GET', `/products?${q}`);
  },
  product: (slug: string) => call<Product>('GET', `/products/${encodeURIComponent(slug)}`),
  cart: () => call<Cart>('GET', '/cart'),
  setQuantity: (variantId: number, quantity: number) =>
    call<Cart>('PUT', `/cart/items/${variantId}`, { body: { quantity } }),
  // The key is created once per checkout attempt, so a double click or a retry is the same order.
  placeOrder: (idempotencyKey: string) =>
    call<Order>('POST', '/orders', { headers: { 'idempotency-key': idempotencyKey } }),
  orders: () => call<Order[]>('GET', '/orders'),
};

export const money = (cents: number) => `€${(cents / 100).toFixed(2)}`;
