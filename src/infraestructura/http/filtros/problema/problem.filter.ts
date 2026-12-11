import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  Logger,
  HttpStatus,
  InternalServerErrorException,
} from '@nestjs/common';
 import { FastifyReply, FastifyRequest } from 'fastify';
@Catch()
export class ProblemFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse();
    const request = ctx.getRequest();

    // Determinar status code
    let status: number;
    if (exception instanceof InternalServerErrorException) {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
    } else if (exception && typeof exception === 'object' && 'status' in exception) {
      status = (exception as { status: number }).status;
    } else {
      status = HttpStatus.INTERNAL_SERVER_ERROR;
    }

    // Construir respuesta problem+json
    const problem = this.buildProblem(status, request, exception);

    // Log del error (sin datos sensibles)
    this.logger.error(
      `${request.method} ${request.path} -> ${status}`,
      exception instanceof Error ? exception.stack : String(exception),
    );

    // Responder siempre con application/problem+json
    response.status(status).type('application/problem+json').json(problem);
  }

  private buildProblem(status: number, req: FastifyRequest, exception: unknown): unknown {
    const detalle = this.extraerDetalle(String(exception));

    return {
      type: this.urlProblemType(status),
      title: this.tituloStatus(status),
      status,
      detail: detalle,
      instance: `${req.protocol}://${req.headers.host}${req.path}`,
    };
  }

  private urlProblemType(status: number): string {
    // Mapeo simple a URLs de problema
    const map: Record<number, string> = {
      400: 'https://telmasur.example/problemas/solicitud-invalida',
      401: 'https://telmasur.example/problemas/credenciales-invalidas',
      403: 'https://telmasur.example/problemas/prohibido',
      404: 'https://telmasur.example/problemas/no-encontrado',
      409: 'https://telmasur.example/problemas/conflicto',
      422: 'https://telmasur.example/problemas/validacion',
      500: 'https://telmasur.example/problemas/servicio-no-disponible',
      503: 'https://telmasur.example/problemas/servicio-no-disponible',
    };
    return map[status] || 'https://telmasur.example/problemas/error';
  }

  private tituloStatus(status: number): string {
    const map: Record<number, string> = {
      400: 'Solicitud inválida',
      401: 'Credenciales inválidas',
      403: 'Prohibido',
      404: 'No encontrado',
      409: 'Conflicto',
      422: 'Datos inválidos',
      500: 'Error interno del servidor',
      503: 'Servicio no disponible',
    };
    return map[status] || 'Error';
  }

  private extraerDetalle(texto: string): string {
    // Intentar extraer message o detail de estructuras conocidas
    const m = texto.match(/"message"\s*:\s*"([^"]+)"$/m);
    if (m && m[1]) return m[1];
    const m2 = texto.match(/"detail"\s*:\s*"([^"]+)"$/m);
    if (m2 && m2[1]) return m2[1];
    return texto.slice(0, 200);
  }
}

