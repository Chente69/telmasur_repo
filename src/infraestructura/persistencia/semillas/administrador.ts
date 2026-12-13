import { hash, type Options } from '@node-rs/argon2';
import type { PrismaClient } from '../generado/client.js';
import {
  validarContrasena,
  type IncumplimientoContrasena,
} from '../../../dominio/usuarios/politica-contrasena.js';

export const NOMBRE_ROL_ADMIN = 'ADMIN';

/**
 * Parámetros de Argon2id fijos por la política (spec.md §10).
 *
 * @node-rs/argon2 declara Algorithm como const enum y isolatedModules prohíbe
 * usarlo como valor en runtime. Argon2id corresponde al valor 2.
 */
const PARAMETROS_ARGON2ID = {
  algorithm: 2 as NonNullable<Options['algorithm']>,
  memoryCost: 19 * 1024,
  timeCost: 2,
  parallelism: 1,
  outputLen: 32,
} as const satisfies Options;

const LONGITUD_MAXIMA_NOMBRE = 20;
const FORMATO_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class ErrorSemillaAdministrador extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ErrorSemillaAdministrador';
  }
}

export interface DatosAdministrador {
  correo: string;
  contrasena: string;
  primerNombre: string;
  primerApellido: string;
}

export interface ResultadoSemillaAdministrador {
  usuarioId: number;
  correo: string;
  rolCreado: boolean;
}

type VariableAdministrador =
  | 'ADMIN_CORREO'
  | 'ADMIN_CONTRASENA'
  | 'ADMIN_PRIMER_NOMBRE'
  | 'ADMIN_PRIMER_APELLIDO';

function leerVariable(
  entorno: NodeJS.ProcessEnv,
  nombre: VariableAdministrador,
): string {
  const valor = entorno[nombre]?.trim();
  if (!valor) {
    throw new ErrorSemillaAdministrador(
      `Falta la variable de entorno ${nombre}.`,
    );
  }
  return valor;
}

function validarNombre(campo: string, valor: string): void {
  const longitud = [...valor].length;
  if (longitud === 0) {
    throw new ErrorSemillaAdministrador(`El campo ${campo} no puede estar vacío.`);
  }
  if (longitud > LONGITUD_MAXIMA_NOMBRE) {
    throw new ErrorSemillaAdministrador(
      `El campo ${campo} supera los ${LONGITUD_MAXIMA_NOMBRE} caracteres.`,
    );
  }
}

function describirIncumplimientos(
  incumplimientos: IncumplimientoContrasena[],
): string {
  const descripciones: Record<IncumplimientoContrasena, string> = {
    longitud_minima: 'debe tener al menos 8 caracteres',
    longitud_maxima: 'no puede superar los 120 caracteres',
    sin_minuscula: 'debe incluir al menos una minúscula',
    sin_mayuscula: 'debe incluir al menos una mayúscula',
    sin_digito: 'debe incluir al menos un dígito',
    igual_a_datos_personales:
      'no puede ser igual al correo ni a los nombres del administrador',
    demasiado_comun: 'figura entre las contraseñas más comunes',
  };

  return incumplimientos.map((codigo) => descripciones[codigo]).join('; ');
}

/**
 * Lee y valida las variables de entorno de la semilla.
 *
 * Lanza `ErrorSemillaAdministrador` con un mensaje en español cuando falta una
 * variable o los datos no cumplen la política.
 */
export function leerDatosAdministrador(
  entorno: NodeJS.ProcessEnv,
): DatosAdministrador {
  const correo = leerVariable(entorno, 'ADMIN_CORREO').toLowerCase();
  const contrasena = leerVariable(entorno, 'ADMIN_CONTRASENA');
  const primerNombre = leerVariable(entorno, 'ADMIN_PRIMER_NOMBRE');
  const primerApellido = leerVariable(entorno, 'ADMIN_PRIMER_APELLIDO');

  if (!FORMATO_CORREO.test(correo)) {
    throw new ErrorSemillaAdministrador(
      'ADMIN_CORREO no tiene un formato de correo válido.',
    );
  }
  validarNombre('ADMIN_PRIMER_NOMBRE', primerNombre);
  validarNombre('ADMIN_PRIMER_APELLIDO', primerApellido);

  const incumplimientos = validarContrasena(contrasena, {
    correo,
    nombres: [primerNombre, primerApellido],
  });
  if (incumplimientos.length > 0) {
    throw new ErrorSemillaAdministrador(
      `ADMIN_CONTRASENA no cumple la política: ${describirIncumplimientos(incumplimientos)}.`,
    );
  }

  return { correo, contrasena, primerNombre, primerApellido };
}

/**
 * Crea el rol ADMIN (si no existe) y el usuario administrador en una sola
 * transacción. Si el correo ya existe, falla sin escribir nada.
 */
export async function ejecutarSemillaAdministrador(
  prisma: PrismaClient,
  datos: DatosAdministrador,
): Promise<ResultadoSemillaAdministrador> {
  const clave = await hash(datos.contrasena, PARAMETROS_ARGON2ID);

  return prisma.$transaction(async (tx) => {
    const usuarioExistente = await tx.usuarios.findFirst({
      where: { email: { equals: datos.correo, mode: 'insensitive' } },
      select: { id: true },
    });
    if (usuarioExistente) {
      throw new ErrorSemillaAdministrador(
        `Ya existe un usuario con el correo ${datos.correo}; no se modificó nada.`,
      );
    }

    let rol = await tx.roles.findFirst({
      where: { nombre: NOMBRE_ROL_ADMIN },
      select: { id: true },
    });
    const rolCreado = rol === null;
    if (rol === null) {
      rol = await tx.roles.create({
        data: { nombre: NOMBRE_ROL_ADMIN },
        select: { id: true },
      });
    }

    const usuario = await tx.usuarios.create({
      data: {
        primer_nombre: datos.primerNombre,
        primer_apellido: datos.primerApellido,
        email: datos.correo,
        clave,
        esta_activo: true,
        debe_cambiar_contrasena: true,
        roles_usuario: { create: { role_id: rol.id } },
      },
      select: { id: true },
    });

    return {
      usuarioId: usuario.id,
      correo: datos.correo,
      rolCreado,
    };
  });
}
