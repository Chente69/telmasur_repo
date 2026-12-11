import type { ZodSchema } from 'zod';
import { Injectable, ArgumentMetadata, PipeTransform, BadRequestException } from '@nestjs/common';

@Injectable()
export class ZodValidationPipe implements PipeTransform {
  constructor(private schema: ZodSchema) {}

  transform(value: unknown, metadata: ArgumentMetadata) {
    const result = this.schema.safeParse(value);

    if (!result.success) {
      const errores = result.error.issues.map((err) => ({
        campo: err.path.join('.'),
        motivo: err.message,
      }));

      throw new BadRequestException({
        type: 'https://telmasur.example/problemas/validacion',
        title: 'Datos inválidos',
        status: 422,
        detail: 'La petición no cumple las reglas de validación.',
        errores,
      });
    }

    return result.data;
  }
}
