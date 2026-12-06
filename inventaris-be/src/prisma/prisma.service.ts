import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor() {
    // PRISMA_LOG_QUERY=true -> cetak SQL tiap query ke terminal (untuk belajar/debug)
    super({ log: process.env.PRISMA_LOG_QUERY === 'true' ? ['query'] : [] });
  }

  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
