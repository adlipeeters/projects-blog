import { Controller, Get, Inject, Param, Query } from '@nestjs/common';
import { z } from 'zod';
import { ZodPipe } from '../common/zod.pipe.js';
import { CatalogService } from './catalog.service.js';

const ListQuery = z.object({
  category: z.string().max(64).optional(),
  cursor: z.coerce.number().int().positive().optional(),
});

@Controller()
export class CatalogController {
  constructor(@Inject(CatalogService) private readonly catalog: CatalogService) {}

  @Get('categories')
  categories() {
    return this.catalog.categories();
  }

  @Get('products')
  list(@Query(new ZodPipe(ListQuery)) query: z.infer<typeof ListQuery>) {
    return this.catalog.list(query.category, query.cursor);
  }

  @Get('products/:slug')
  product(@Param('slug') slug: string) {
    return this.catalog.product(slug);
  }
}
