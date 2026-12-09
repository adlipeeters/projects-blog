import { DynamicModule, Global, Module } from '@nestjs/common';
import { AuthModule } from './auth/auth.module.js';
import { CartModule } from './cart/cart.module.js';
import { CatalogModule } from './catalog/catalog.module.js';
import { CONFIG, type Config } from './config.js';
import { HealthModule } from './health/health.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { PrismaService } from './prisma.service.js';

@Global()
@Module({})
class CoreModule {
  static forConfig(config: Config): DynamicModule {
    return {
      module: CoreModule,
      providers: [{ provide: CONFIG, useValue: config }, PrismaService],
      exports: [CONFIG, PrismaService],
    };
  }
}

// The modular monolith: one deployable, one module per part of the store.
@Module({})
export class AppModule {
  static forConfig(config: Config): DynamicModule {
    return {
      module: AppModule,
      imports: [
        CoreModule.forConfig(config),
        AuthModule,
        CatalogModule,
        CartModule,
        OrdersModule,
        HealthModule,
      ],
    };
  }
}
