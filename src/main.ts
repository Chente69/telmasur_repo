import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import fastifyCookie from '@fastify/cookie';
import fastifyCors from '@fastify/cors';
import pino from 'pino';
import { pinoHttp } from 'pino-http';
import { AppModule } from './app.module.js';
import { corsConfig } from './infraestructura/config/cors.config.js';
import { env } from './infraestructura/config/env.config.js';
import { ProblemFilter } from './infraestructura/http/filtros/problema/problem.filter.js';

/** Petición tal como la recibe un middleware de middie: `IncomingMessage` más datos inyectados. */
interface PeticionMiddleware extends IncomingMessage {
  correlationId?: string;
  ip?: string;
}

/** Node entrega los encabezados repetidos concatenados; el array cubre el caso defensivo. */
function valorCabecera(valor: string | string[] | undefined): string | undefined {
  return Array.isArray(valor) ? valor.join(', ') : valor;
}

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter(),
  );

  // Prefijo global /api/v1 (salud queda fuera)
  app.setGlobalPrefix('api/v1', {
    exclude: ['health/live', 'health/ready'],
  });

  // Filtro global problem+json
  app.useGlobalFilters(new ProblemFilter());

  await app.register(fastifyCors, {
    origin: corsConfig.origin,
    methods: corsConfig.methods,
    allowedHeaders: corsConfig.allowedHeaders,
    credentials: corsConfig.credentials,
    maxAge: corsConfig.maxAge,
  });

  await app.register(fastifyCookie);

  app.use((req: PeticionMiddleware, res: ServerResponse, next: () => void) => {
    const correlationId = valorCabecera(req.headers['x-request-id']) || randomUUID();
    res.setHeader('X-Request-Id', correlationId);
    req.correlationId = correlationId;
    next();
  });

  const logger = pinoHttp({
    logger: pino({ level: 'info' }),
    redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]', 'req.body.password', 'req.body.clave'],
    customProps: (req: PeticionMiddleware) => ({
      requestId: valorCabecera(req.headers['x-request-id']) || req.correlationId || 'unknown',
      ip: req.ip,
    }),
  });

  app.use(logger);
  app.enableShutdownHooks();
  await app.listen(env.PORT, '0.0.0.0');
}

void bootstrap();
