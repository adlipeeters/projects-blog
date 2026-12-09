import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { CATEGORIES, generateCatalog } from './catalog.js';

// Loads the catalog into an empty database. Refuses to run twice so it never mixes with orders.
async function main(): Promise<void> {
  const url =
    process.env['DATABASE_URL'] ?? 'postgresql://dropzone:dropzone@localhost:5433/dropzone';
  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  try {
    if ((await db.product.count()) > 0) {
      console.log('catalog already seeded, nothing to do');
      return;
    }
    const categories = new Map<string, number>();
    for (const c of CATEGORIES) {
      const row = await db.category.create({ data: c });
      categories.set(c.slug, row.id);
    }
    const products = generateCatalog();
    for (const p of products) {
      await db.product.create({
        data: {
          slug: p.slug,
          name: p.name,
          description: p.description,
          categoryId: categories.get(p.category)!,
          imageUrl: `/images/${p.category}.svg`,
          variants: { create: p.variants },
        },
      });
    }
    const variants = products.reduce((n, p) => n + p.variants.length, 0);
    console.log(`seeded ${products.length} products, ${variants} variants`);
  } finally {
    await db.$disconnect();
  }
}

await main();
