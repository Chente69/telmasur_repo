import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { hash } from '@node-rs/argon2';
import { PrismaClient } from '../dist/infraestructura/persistencia/generado/client.js';

try {
  process.loadEnvFile('.env');
} catch {
  // .env es opcional; las variables pueden venir del entorno.
}

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Falta la variable de entorno requerida: ${name}`);
  }
  return value;
}

async function main(): Promise<void> {
  const databaseUrl = required('DATABASE_URL');
  const email = required('ADMIN_CORREO').trim().toLowerCase();
  const password = required('ADMIN_CONTRASENA');
  const primerNombre = required('ADMIN_PRIMER_NOMBRE').trim();
  const primerApellido = required('ADMIN_PRIMER_APELLIDO').trim();

  const pool = new Pool({ connectionString: databaseUrl });
  const adapter = new PrismaPg(pool, { schema: 'admin_schema', disposeExternalPool: false });
  const prisma = new PrismaClient({ adapter } as any);

  try {
    let role = await (prisma as any).roles.findFirst({
      where: { nombre: 'ADMIN' },
    });
    if (!role) {
      role = await (prisma as any).roles.create({
        data: {
          nombre: 'ADMIN',
          descripcion: 'Administrador del sistema',
        },
      });
      console.log(`Rol ADMIN creado (id=${role.id}).`);
    } else {
      console.log(`Rol ADMIN ya existe (id=${role.id}).`);
    }

    const existing = await (prisma as any).usuarios.findUnique({
      where: { email },
    });

    if (!existing) {
      const claveHash = await hash(password);
      const user = await (prisma as any).usuarios.create({
        data: {
          primer_nombre: primerNombre,
          segundo_nombre: null,
          primer_apellido: primerApellido,
          segundo_apellido: null,
          email,
          clave: claveHash,
          esta_activo: true,
          debe_cambiar_contrasena: false,
        },
      });

      await (prisma as any).roles_usuario.upsert({
        where: {
          usuario_id_role_id: {
            usuario_id: user.id,
            role_id: role.id,
          },
        },
        update: {},
        create: {
          usuario_id: user.id,
          role_id: role.id,
        },
      });

      console.log(`Usuario admin creado: ${email} (id=${user.id}) con rol ADMIN.`);
    } else {
      const assignment = await (prisma as any).roles_usuario.findFirst({
        where: { usuario_id: existing.id, role_id: role.id },
      });
      if (!assignment) {
        await (prisma as any).roles_usuario.create({
          data: { usuario_id: existing.id, role_id: role.id },
        });
        console.log(`Usuario admin existente (${email}) asociado al rol ADMIN.`);
      } else {
        console.log(`Usuario admin ya existe (${email}); sin cambios.`);
      }
    }
  } finally {
    await (prisma as any).$disconnect();
    await pool.end();
  }
}

main().catch((error) => {
  console.error('Error en seed:admin:', error);
  process.exit(1);
});