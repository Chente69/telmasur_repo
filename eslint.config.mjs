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
