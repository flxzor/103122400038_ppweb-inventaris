import { Reflector } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CategoriesController } from './categories.controller.js';
import { CategoriesService } from './categories.service.js';

describe('CategoriesController', () => {
  let controller: CategoriesController;
  let service: { findAll: Mock; create: Mock };

  beforeEach(async () => {
    // Service palsu: controller hanya meneruskan ke service
    service = { findAll: vi.fn(), create: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoriesController],
      providers: [{ provide: CategoriesService, useValue: service }],
    }).compile();

    controller = module.get<CategoriesController>(CategoriesController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('findAll meneruskan hasil dari service', async () => {
    service.findAll.mockResolvedValue([{ id: '1', name: 'Minuman' }]);

    await expect(controller.findAll()).resolves.toEqual([
      { id: '1', name: 'Minuman' },
    ]);
  });

  it('create meneruskan DTO ke service', async () => {
    service.create.mockResolvedValue({ id: '1', name: 'Makanan' });

    await controller.create({ name: 'Makanan' });

    expect(service.create).toHaveBeenCalledWith({ name: 'Makanan' });
  });

  it('dilindungi JwtAuthGuard di tingkat kelas', () => {
    // '__guards__' = kunci metadata yang diisi dekorator @UseGuards()
    const guards = new Reflector().get<unknown[]>(
      '__guards__',
      CategoriesController,
    );

    expect(guards).toEqual([JwtAuthGuard]);
  });
});
