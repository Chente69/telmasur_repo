import { crearClientePrisma } from '../cliente-prisma.js';
import {
  ErrorSemillaAdministrador,
  ejecutarSemillaAdministrador,
  leerDatosAdministrador,
} from './administrador.js';

function cargarEntorno(): void {
  try {
    process.loadEnvFile('.env');
  } catch {
    // .env es opcional: CI y contenedores inyectan las variables directamente.
  }
}

async function principal(): Promise<void> {
  cargarEntorno();

  const datos = leerDatosAdministrador(process.env);
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new ErrorSemillaAdministrador(
      'Falta la variable de entorno DATABASE_URL.',
    );
  }

  const cliente = crearClientePrisma(url);
  try {
    const resultado = await ejecutarSemillaAdministrador(
      cliente.prisma,
      datos,
    );
    const estadoRol = resultado.rolCreado ? 'creado' : 'ya existía';
    console.log(
      `Semilla completada: usuario ${resultado.correo} (id ${resultado.usuarioId}); rol ADMIN ${estadoRol}.`,
    );
  } finally {
    await cliente.cerrar();
  }
}

principal().catch((error: unknown) => {
  if (error instanceof ErrorSemillaAdministrador) {
    console.error(`Error: ${error.message}`);
  } else {
    console.error('Error inesperado en la semilla:', error);
  }
  process.exitCode = 1;
});
