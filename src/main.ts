import 'reflect-metadata';
import { randomUUID } from 'node:crypto';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import fastifyCookie from '@fastify/cookie';
import fastifyCors from '@fastify/cors';
import pino from 'pino';
import { pinoHttp } from 'pino-http';
import { AppModule } from './app.module.js';
import { corsConfig } from './infraestructura/config/cors.config.js';
import { ProblemFilter } from './infraestructura/http/filtros/problema/problem.filter';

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

  await app.register(fastifyCors as any, {
    origin: corsConfig.origin,
    methods: corsConfig.methods,
    allowedHeaders: corsConfig.allowedHeaders,
    credentials: corsConfig.credentials,
    maxAge: corsConfig.maxAge,
  });

  await app.register(fastifyCookie as any);

  app.use((req: any, res: any, next: any) => {
    const correlationId = req.headers['x-request-id'] || randomUUID();
    res.setHeader('X-Request-Id', correlationId);
    req.correlationId = correlationId;
    next();
  });

  const logger = (pinoHttp as any)({
    logger: pino({ level: 'info' }),
    redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]', 'req.body.password', 'req.body.clave'],
    customProps: (req: any) => ({
      requestId: req.headers['x-request-id'] || req.correlationId || 'unknown',
      ip: req.ip,
    }),
  });

  app.use(logger);
  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}

void bootstrap();
