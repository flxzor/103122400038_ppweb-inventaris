import { Reflector } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { ProductsController } from './products.controller.js';
import { ProductsService } from './products.service.js';

describe('ProductsController', () => {
  let controller: ProductsController;
  let service: { findAll: Mock; remove: Mock };

  beforeEach(async () => {
    // Service palsu: controller hanya meneruskan ke service
    service = { findAll: vi.fn(), remove: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductsController],
      providers: [{ provide: ProductsService, useValue: service }],
    }).compile();

    controller = module.get<ProductsController>(ProductsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('findAll meneruskan query ke service', async () => {
    service.findAll.mockResolvedValue([]);

    await controller.findAll({ search: 'teh', lowStock: true });

    expect(service.findAll).toHaveBeenCalledWith({
      search: 'teh',
      lowStock: true,
    });
  });

  it('remove meneruskan id ke service', async () => {
    service.remove.mockResolvedValue(undefined);

    await controller.remove('1');

    expect(service.remove).toHaveBeenCalledWith('1');
  });

  it('dilindungi JwtAuthGuard di tingkat kelas', () => {
    // '__guards__' = kunci metadata yang diisi dekorator @UseGuards()
    const guards = new Reflector().get<unknown[]>(
      '__guards__',
      ProductsController,
    );

    expect(guards).toEqual([JwtAuthGuard]);
  });
});
