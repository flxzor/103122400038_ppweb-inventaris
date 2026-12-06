import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

interface PrismaErrorMessages {
  unique?: string;
  notFound?: string;
  foreignKey?: string;
}

export function handlePrismaError(
  error: unknown,
  messages: PrismaErrorMessages = {},
): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      throw new ConflictException(messages.unique ?? 'Data sudah ada');
    }
    if (error.code === 'P2003') {
      throw new BadRequestException(
        messages.foreignKey ?? 'Relasi tidak valid',
      );
    }
    if (error.code === 'P2025') {
      throw new NotFoundException(messages.notFound ?? 'Data tidak ditemukan');
    }
  }
  throw error;
}

