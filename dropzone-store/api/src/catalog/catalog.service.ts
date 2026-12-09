import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma.service.js';

export const PAGE_SIZE = 24;

export interface ProductSummary {
  slug: string;
  name: string;
  category: string;
  imageUrl: string;
  fromPriceCents: number;
  inStock: boolean;
}

@Injectable()
export class CatalogService {
  constructor(@Inject(PrismaService) private readonly db: PrismaService) {}

  async categories() {
    return this.db.category.findMany({
      select: { slug: true, name: true },
      orderBy: { name: 'asc' },
    });
  }

  // Keyset paging on product id: stable under inserts and cheap at any depth.
  async list(category: string | undefined, cursor: number | undefined) {
    const rows = await this.db.product.findMany({
      where: {
        ...(category ? { category: { slug: category } } : {}),
        ...(cursor ? { id: { gt: cursor } } : {}),
      },
      orderBy: { id: 'asc' },
      take: PAGE_SIZE + 1,
      select: {
        id: true,
        slug: true,
        name: true,
        imageUrl: true,
        category: { select: { slug: true } },
        variants: { select: { priceCents: true, stock: true } },
      },
    });
    const page = rows.slice(0, PAGE_SIZE);
    const items: ProductSummary[] = page.map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category.slug,
      imageUrl: p.imageUrl,
      fromPriceCents: Math.min(...p.variants.map((v) => v.priceCents)),
      inStock: p.variants.some((v) => v.stock > 0),
    }));
    const last = page.at(-1);
    return { items, nextCursor: rows.length > PAGE_SIZE && last ? last.id : null };
  }

  async product(slug: string) {
    const product = await this.db.product.findUnique({
      where: { slug },
      select: {
        slug: true,
        name: true,
        description: true,
        imageUrl: true,
        category: { select: { slug: true, name: true } },
        variants: {
          orderBy: { id: 'asc' },
          select: { id: true, sku: true, size: true, colour: true, priceCents: true, stock: true },
        },
      },
    });
    if (!product) throw new NotFoundException();
    return product;
  }
}
