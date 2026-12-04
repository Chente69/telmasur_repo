import { describe, expect, it } from 'vitest';
import {
  LONGITUD_MAXIMA_CONTRASENA,
  validarContrasena,
} from './politica-contrasena.js';

const CONTEXTO = {
  correo: 'ana@telmasur.example',
  nombres: ['Ana', 'Pérez'],
};

describe('validarContrasena', () => {
  it('acepta una contraseña que cumple toda la política', () => {
    expect(validarContrasena('Clave-Segura-2026', CONTEXTO)).toEqual([]);
  });

  it('acepta acentos en mayúsculas y minúsculas', () => {
    expect(validarContrasena('AñO-2026', CONTEXTO)).toEqual([]);
  });

  it('exige la longitud mínima de 8 caracteres', () => {
    expect(validarContrasena('Ab1', CONTEXTO)).toContain('longitud_minima');
  });

  it(`exige no superar ${LONGITUD_MAXIMA_CONTRASENA} caracteres`, () => {
    const contrasena = `Aa1${'x'.repeat(LONGITUD_MAXIMA_CONTRASENA)}`;
    expect(validarContrasena(contrasena, CONTEXTO)).toContain(
      'longitud_maxima',
    );
  });

  it('exige al menos una minúscula', () => {
    expect(validarContrasena('CLAVE-2026', CONTEXTO)).toContain(
      'sin_minuscula',
    );
  });

  it('exige al menos una mayúscula', () => {
    expect(validarContrasena('clave-2026', CONTEXTO)).toContain(
      'sin_mayuscula',
    );
  });

  it('exige al menos un dígito', () => {
    expect(validarContrasena('Clave-Segura', CONTEXTO)).toContain('sin_digito');
  });

  it('rechaza la contraseña igual al correo sin distinguir mayúsculas', () => {
    expect(
      validarContrasena('ANA@TELMASUR.EXAMPLE', CONTEXTO),
    ).toContain('igual_a_datos_personales');
  });

  it('rechaza la contraseña igual a un nombre', () => {
    expect(validarContrasena('Pérez', CONTEXTO)).toContain(
      'igual_a_datos_personales',
    );
  });

  it('rechaza una contraseña de la lista de comunes', () => {
    expect(validarContrasena('Password123', CONTEXTO)).toContain(
      'demasiado_comun',
    );
  });

  it('acumula todos los criterios incumplidos', () => {
    expect(validarContrasena('abc', CONTEXTO)).toEqual(
      expect.arrayContaining(['longitud_minima', 'sin_mayuscula', 'sin_digito']),
    );
  });
});
