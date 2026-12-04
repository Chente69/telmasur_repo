import { CONTRASENAS_COMUNES } from './contrasenas-comunes.js';

export const LONGITUD_MINIMA_CONTRASENA = 8;
export const LONGITUD_MAXIMA_CONTRASENA = 120;

export type IncumplimientoContrasena =
  | 'longitud_minima'
  | 'longitud_maxima'
  | 'sin_minuscula'
  | 'sin_mayuscula'
  | 'sin_digito'
  | 'igual_a_datos_personales'
  | 'demasiado_comun';

export interface ContextoContrasena {
  correo: string;
  nombres: readonly string[];
}

function normalizar(valor: string): string {
  return valor.trim().toLowerCase();
}

/**
 * Aplica la política de contraseñas de `spec.md` §10 y devuelve la lista de
 * criterios incumplidos. Una contraseña válida devuelve un arreglo vacío.
 */
export function validarContrasena(
  contrasena: string,
  contexto: ContextoContrasena,
): IncumplimientoContrasena[] {
  const incumplimientos: IncumplimientoContrasena[] = [];
  const longitud = [...contrasena].length;

  if (longitud < LONGITUD_MINIMA_CONTRASENA) {
    incumplimientos.push('longitud_minima');
  }
  if (longitud > LONGITUD_MAXIMA_CONTRASENA) {
    incumplimientos.push('longitud_maxima');
  }
  if (!/\p{Ll}/u.test(contrasena)) {
    incumplimientos.push('sin_minuscula');
  }
  if (!/\p{Lu}/u.test(contrasena)) {
    incumplimientos.push('sin_mayuscula');
  }
  if (!/\p{Nd}/u.test(contrasena)) {
    incumplimientos.push('sin_digito');
  }

  const normalizada = normalizar(contrasena);
  const datosPersonales = [contexto.correo, ...contexto.nombres]
    .map(normalizar)
    .filter((valor) => valor.length > 0);

  if (datosPersonales.includes(normalizada)) {
    incumplimientos.push('igual_a_datos_personales');
  }
  if (CONTRASENAS_COMUNES.has(normalizada)) {
    incumplimientos.push('demasiado_comun');
  }

  return incumplimientos;
}
