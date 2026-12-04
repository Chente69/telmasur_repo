import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from './generado/client.js';

export interface ClientePrisma {
  prisma: PrismaClient;
  cerrar(): Promise<void>;
}

/**
 * Crea el cliente de Prisma sobre un pool de `pg`.
 *
 * El esquema se fija de forma explícita: el cliente generado ya cualifica las
 * tablas, pero el adaptador necesita saber cuál es el esquema por defecto.
 */
export function crearClientePrisma(connectionString: string): ClientePrisma {
  const pool = new Pool({ connectionString });
  const adaptador = new PrismaPg(pool, {
    schema: 'admin_schema',
    disposeExternalPool: false,
  });
  const prisma = new PrismaClient({ adapter: adaptador });

  return {
    prisma,
    async cerrar(): Promise<void> {
      await prisma.$disconnect();
      await pool.end();
    },
  };
}
