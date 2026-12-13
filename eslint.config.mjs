// @ts-check
import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['dist/**', 'coverage/**', 'node_modules/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      globals: {
        ...globals.node,
      },
      sourceType: 'module',
    },
  },
  {
    files: ['src/dominio/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@nestjs/*', '@prisma/*', 'fastify', 'pg', 'nodemailer', 'pino', 'pino-http'],
              message: 'El dominio no importa infraestructura ni frameworks.',
            },
            {
              group: ['**/aplicacion/**', '**/infraestructura/**'],
              message: 'El dominio no importa capas exteriores.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/aplicacion/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@prisma/*', 'fastify', 'pg'],
              message: 'La aplicación no importa persistencia ni HTTP.',
            },
            {
              group: ['**/infraestructura/**'],
              message: 'La aplicación no importa infraestructura.',
            },
          ],
        },
      ],
    },
  },
  {
    /* Excepción deliberada: PrismaService es el puerto de persistencia
     * declarado de la capa de aplicación (deuda técnica: ports & adapters).
     * Ver docs/arquitectura.md para el plan de refactoring.
     */
    files: ['src/aplicacion/auth/auth.service.ts',
      'src/aplicacion/auth/auth.guard.ts',
      'src/aplicacion/auth/auth.module.ts',
      'src/aplicacion/roles/roles.module.ts',
      'src/aplicacion/roles/roles.service.ts',
      'src/aplicacion/usuarios/users.module.ts',
      'src/aplicacion/usuarios/users.service.ts'],
    rules: {
      'no-restricted-imports': 'off',
    },
  },
  {
    files: ['src/infraestructura/persistencia/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/infraestructura/http/**'],
              message: 'La persistencia no importa HTTP.',
            },
          ],
        },
      ],
    },
  },
);
