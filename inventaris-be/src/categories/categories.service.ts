import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { handlePrismaError } from '../common/prisma-error.util.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateCategoryDto } from './dto/create-category.dto.js';
import { UpdateCategoryDto } from './dto/update-category.dto.js';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: { _count: { select: { products: true } } },
    });
  }

  async findOne(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
    });
    if (!category) {
      throw new NotFoundException('Kategori tidak ditemukan');
    }
    return category;
  }

  async create(dto: CreateCategoryDto) {
    try {
      return await this.prisma.category.create({
        data: { name: dto.name },
      });
    } catch (error) {
      handlePrismaError(error, { unique: 'Nama kategori sudah ada' });
    }
  }

  async update(id: string, dto: UpdateCategoryDto) {
    try {
      return await this.prisma.category.update({
        where: { id },
        data: dto,
      });
    } catch (error) {
      handlePrismaError(error, {
        unique: 'Nama kategori sudah ada',
        notFound: 'Kategori tidak ditemukan',
      });
    }
  }

  async remove(id: string) {
    const productCount = await this.prisma.product.count({
      where: { categoryId: id },
    });
    if (productCount > 0) {
      throw new ConflictException('Kategori masih digunakan oleh produk');
    }

    try {
      await this.prisma.category.delete({ where: { id } });
    } catch (error) {
      handlePrismaError(error, { notFound: 'Kategori tidak ditemukan' });
    }
  }
}
