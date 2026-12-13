import { z } from 'zod';

const envSchema = z.object({
  PORT: z.coerce
    .number()
    .int('PORT debe ser un número entero')
    .min(1, 'PORT debe estar entre 1 y 65535')
    .max(65535, 'PORT debe estar entre 1 y 65535'),
  CORS_ORIGIN: z
    .string()
    .trim()
    .min(1, 'CORS_ORIGIN es obligatorio')
    .url('CORS_ORIGIN debe ser una URL válida')
    .refine(
      (value) => {
        try {
          return new URL(value).origin === value;
        } catch {
          return false;
        }
      },
      'CORS_ORIGIN debe ser un origen exacto, sin ruta, query ni hash',
    ),
});

const resultado = envSchema.safeParse(process.env);

if (!resultado.success) {
  const detalles = resultado.error.issues
    .map((issue) => `- ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');

  throw new Error(`Configuración de entorno inválida:\n${detalles}`);
}

export const env = resultado.data;
