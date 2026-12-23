import { Module } from '@nestjs/common';
import { CategoriesModule } from '../categories/categories.module.js';
import { ProductsModule } from '../products/products.module.js';
import { AiController } from './ai.controller.js';
import { AiService } from './ai.service.js';

@Module({
  imports: [ProductsModule, CategoriesModule],
  controllers: [AiController],
  providers: [AiService],
})
export class AiModule {}
