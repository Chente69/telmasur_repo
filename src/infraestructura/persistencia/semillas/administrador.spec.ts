import { describe, expect, it } from 'vitest';
import {
  ErrorSemillaAdministrador,
  leerDatosAdministrador,
} from './administrador.js';

const ENTORNO_VALIDO: NodeJS.ProcessEnv = {
  ADMIN_CORREO: 'Admin@Telmasur.Example',
  ADMIN_CONTRASENA: 'Clave-Segura-2026',
  ADMIN_PRIMER_NOMBRE: 'Administrador',
  ADMIN_PRIMER_APELLIDO: 'Sistema',
};

describe('leerDatosAdministrador', () => {
  it('normaliza el correo a minúsculas y recorta espacios', () => {
    const datos = leerDatosAdministrador({
      ...ENTORNO_VALIDO,
      ADMIN_CORREO: '  Admin@Telmasur.Example  ',
      ADMIN_PRIMER_NOMBRE: '  Administrador  ',
    });

    expect(datos.correo).toBe('admin@telmasur.example');
    expect(datos.primerNombre).toBe('Administrador');
  });

  it.each([
    'ADMIN_CORREO',
    'ADMIN_CONTRASENA',
    'ADMIN_PRIMER_NOMBRE',
    'ADMIN_PRIMER_APELLIDO',
  ])('falla si falta %s', (variable) => {
    const entorno = { ...ENTORNO_VALIDO };
    delete entorno[variable];

    expect(() => leerDatosAdministrador(entorno)).toThrow(
      new RegExp(variable),
    );
  });

  it('falla si el correo no tiene formato válido', () => {
    expect(() =>
      leerDatosAdministrador({ ...ENTORNO_VALIDO, ADMIN_CORREO: 'sin-arroba' }),
    ).toThrow(/formato de correo/);
  });

  it('falla si un nombre supera los 20 caracteres', () => {
    expect(() =>
      leerDatosAdministrador({
        ...ENTORNO_VALIDO,
        ADMIN_PRIMER_NOMBRE: 'x'.repeat(21),
      }),
    ).toThrow(/20 caracteres/);
  });

  it('falla si la contraseña no cumple la política', () => {
    expect(() =>
      leerDatosAdministrador({
        ...ENTORNO_VALIDO,
        ADMIN_CONTRASENA: 'corta',
      }),
    ).toThrow(ErrorSemillaAdministrador);
  });
});
