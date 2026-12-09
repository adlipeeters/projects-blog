import { randomUUID } from 'node:crypto';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import pg from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';

// Runs only with DB_TESTS=1 against the local Postgres (make test-db).
const run = process.env['DB_TESTS'] ? describe : describe.skip;

run('API against Postgres', () => {
  let app: NestFastifyApplication;
  let db: pg.Client;

  beforeAll(async () => {
    app = await createApp(
      loadConfig({ NODE_ENV: 'test', DB_NAME: 'dropzone_test', AUTH_MODE: 'dev' }),
    );
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
    db = new pg.Client({
      connectionString: 'postgresql://dropzone:dropzone@localhost:5433/dropzone_test',
    });
    await db.connect();
  });

  afterAll(async () => {
    await db?.end();
    await app?.close();
  });

  const customer = () => ({ authorization: `Bearer dev:${randomUUID()}` });
  const call = (method: 'GET' | 'PUT' | 'POST', url: string, headers = {}, payload?: object) =>
    app.inject({ method, url, headers, ...(payload ? { payload } : {}) });

  async function variantWithStock(stock: number): Promise<{ id: number; sku: string }> {
    const { rows } = await db.query<{ id: number; sku: string }>(
      'UPDATE variant SET stock = $1 WHERE id = (SELECT id FROM variant WHERE stock > 0 ORDER BY random() LIMIT 1) RETURNING id, sku',
      [stock],
    );
    return rows[0]!;
  }

  it('pages through the whole catalog with the cursor', async () => {
    let cursor: number | null = null;
    let seen = 0;
    do {
      const res = await call('GET', `/api/products${cursor ? `?cursor=${cursor}` : ''}`);
      expect(res.statusCode).toBe(200);
      const body = res.json() as { items: unknown[]; nextCursor: number | null };
      seen += body.items.length;
      cursor = body.nextCursor;
    } while (cursor);
    expect(seen).toBe(300);
  });

  it('filters by category and shows a product with its variants', async () => {
    const list = (await call('GET', '/api/products?category=ropes')).json() as {
      items: { slug: string; category: string }[];
    };
    expect(list.items.every((p) => p.category === 'ropes')).toBe(true);
    const product = await call('GET', `/api/products/${list.items[0]!.slug}`);
    expect(product.statusCode).toBe(200);
    expect((product.json() as { variants: unknown[] }).variants.length).toBeGreaterThan(0);
  });

  it('asks for a token on the cart', async () => {
    expect((await call('GET', '/api/cart')).statusCode).toBe(401);
    expect((await call('GET', '/api/cart', { authorization: 'Bearer nonsense' })).statusCode).toBe(
      401,
    );
  });

  it('places an order once per idempotency key and decrements stock', async () => {
    const me = customer();
    const v = await variantWithStock(5);
    expect((await call('PUT', `/api/cart/items/${v.id}`, me, { quantity: 2 })).statusCode).toBe(
      200,
    );

    const key = { 'idempotency-key': `order-${randomUUID()}` };
    const first = await call('POST', '/api/orders', { ...me, ...key });
    expect(first.statusCode).toBe(201);
    const again = await call('POST', '/api/orders', { ...me, ...key });
    expect(again.statusCode).toBe(200);
    expect((again.json() as { id: string }).id).toBe((first.json() as { id: string }).id);

    const { rows } = await db.query<{ stock: number }>('SELECT stock FROM variant WHERE id = $1', [
      v.id,
    ]);
    expect(rows[0]!.stock).toBe(3);
    expect(
      ((await call('GET', '/api/cart', me)).json() as { items: unknown[] }).items,
    ).toHaveLength(0);
  });

  it('sells the last unit to exactly one of ten buyers racing for it', async () => {
    const v = await variantWithStock(1);
    const buyers = Array.from({ length: 10 }, customer);
    for (const b of buyers) await call('PUT', `/api/cart/items/${v.id}`, b, { quantity: 1 });

    const results = await Promise.all(
      buyers.map((b) =>
        call('POST', '/api/orders', { ...b, 'idempotency-key': `race-${randomUUID()}` }),
      ),
    );
    const codes = results.map((r) => r.statusCode).sort();
    expect(codes.filter((c) => c === 201)).toHaveLength(1);
    expect(codes.filter((c) => c === 409)).toHaveLength(9);
    const { rows } = await db.query<{ stock: number }>('SELECT stock FROM variant WHERE id = $1', [
      v.id,
    ]);
    expect(rows[0]!.stock).toBe(0);
  });

  it("hides another customer's order", async () => {
    const owner = customer();
    const v = await variantWithStock(3);
    await call('PUT', `/api/cart/items/${v.id}`, owner, { quantity: 1 });
    const order = (
      await call('POST', '/api/orders', { ...owner, 'idempotency-key': `own-${randomUUID()}` })
    ).json() as {
      id: string;
    };
    expect((await call('GET', `/api/orders/${order.id}`, owner)).statusCode).toBe(200);
    expect((await call('GET', `/api/orders/${order.id}`, customer())).statusCode).toBe(404);
  });

  it('requires an idempotency key', async () => {
    expect((await call('POST', '/api/orders', customer())).statusCode).toBe(400);
  });
});
