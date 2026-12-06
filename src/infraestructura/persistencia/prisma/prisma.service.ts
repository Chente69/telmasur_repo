import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from '../generado/client.js';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly pool: Pool;

  constructor() {
    const connectionString = process.env.DATABASE_URL ?? '';
    const pool = new Pool({ connectionString });
    const adapter = new PrismaPg(pool, { schema: 'admin_schema', disposeExternalPool: false });
    super({ adapter } as any);
    this.pool = pool;
  }

  async onModuleInit(): Promise<void> {
    await (this as any).$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await (this as any).$disconnect();
    await this.pool.end();
  }
}