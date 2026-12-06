import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Prisma } from '@prisma/client';
import type { Mock } from 'vitest';
import { PrismaService } from '../prisma/prisma.service.js';
import { CategoriesService } from './categories.service.js';

// Membuat error Prisma "sungguhan" dengan kode tertentu (mis. P2002, P2025)
function prismaError(code: string) {
  return new Prisma.PrismaClientKnownRequestError('mock error', {
    code,
    clientVersion: 'test',
  });
}

describe('CategoriesService', () => {
  let service: CategoriesService;
  let prisma: {
    category: {
      findMany: Mock;
      findUnique: Mock;
      create: Mock;
      update: Mock;
      delete: Mock;
    };
    product: { count: Mock };
  };

  beforeEach(async () => {
    // Arrange (bersama): Prisma palsu, semua method jadi vi.fn()
    prisma = {
      category: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
      product: { count: vi.fn() },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        { provide: PrismaService, useValue: prisma }, // <- override DI
      ],
    }).compile();

    service = module.get<CategoriesService>(CategoriesService);
  });

  describe('findAll', () => {
    it('mengurutkan berdasarkan nama & menyertakan jumlah produk', async () => {
      const data = [{ id: '1', name: 'Minuman', _count: { products: 2 } }];
      prisma.category.findMany.mockResolvedValue(data);

      const result = await service.findAll();

      expect(prisma.category.findMany).toHaveBeenCalledWith({
        orderBy: { name: 'asc' },
        include: { _count: { select: { products: true } } },
      });
      expect(result).toEqual(data);
    });
  });

  describe('findOne', () => {
    it('mengembalikan kategori saat ditemukan', async () => {
      const category = { id: '1', name: 'Minuman' };
      prisma.category.findUnique.mockResolvedValue(category);

      await expect(service.findOne('1')).resolves.toEqual(category);
      expect(prisma.category.findUnique).toHaveBeenCalledWith({
        where: { id: '1' },
      });
    });

    it('melempar NotFoundException saat kategori tidak ada', async () => {
      prisma.category.findUnique.mockResolvedValue(null);

      await expect(service.findOne('missing')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('create', () => {
    it('menyimpan kategori baru', async () => {
      prisma.category.create.mockResolvedValue({ id: '1', name: 'Makanan' });

      const result = await service.create({ name: 'Makanan' });

      expect(prisma.category.create).toHaveBeenCalledWith({
        data: { name: 'Makanan' },
      });
      expect(result).toEqual({ id: '1', name: 'Makanan' });
    });

    it('melempar ConflictException saat nama sudah ada (P2002)', async () => {
      prisma.category.create.mockRejectedValue(prismaError('P2002'));

      await expect(service.create({ name: 'Minuman' })).rejects.toThrow(
        ConflictException,
      );
    });

    it('melempar ulang error yang bukan error Prisma yang dikenal', async () => {
      prisma.category.create.mockRejectedValue(new Error('koneksi putus'));

      await expect(service.create({ name: 'X' })).rejects.toThrow(
        'koneksi putus',
      );
    });
  });

  describe('update', () => {
    it('memperbarui kategori yang ada', async () => {
      prisma.category.update.mockResolvedValue({ id: '1', name: 'Baru' });

      const result = await service.update('1', { name: 'Baru' });

      expect(prisma.category.update).toHaveBeenCalledWith({
        where: { id: '1' },
        data: { name: 'Baru' },
      });
      expect(result).toEqual({ id: '1', name: 'Baru' });
    });

    it('melempar NotFoundException saat id tidak ada (P2025)', async () => {
      prisma.category.update.mockRejectedValue(prismaError('P2025'));

      await expect(service.update('missing', { name: 'X' })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('menolak (409) & tidak menghapus saat kategori masih dipakai produk', async () => {
      prisma.product.count.mockResolvedValue(3);

      await expect(service.remove('1')).rejects.toThrow(ConflictException);
      expect(prisma.category.delete).not.toHaveBeenCalled();
    });

    it('menghapus kategori yang tidak dipakai', async () => {
      prisma.product.count.mockResolvedValue(0);
      prisma.category.delete.mockResolvedValue({ id: '1' });

      await service.remove('1');

      expect(prisma.product.count).toHaveBeenCalledWith({
        where: { categoryId: '1' },
      });
      expect(prisma.category.delete).toHaveBeenCalledWith({
        where: { id: '1' },
      });
    });

    it('melempar NotFoundException saat id tidak ada (P2025)', async () => {
      prisma.product.count.mockResolvedValue(0);
      prisma.category.delete.mockRejectedValue(prismaError('P2025'));

      await expect(service.remove('missing')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
