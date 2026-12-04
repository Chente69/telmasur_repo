import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './app.module.js';
import { corsConfig } from './infraestructura/config/cors.config';
import { cookieSettings } from './infraestructura/config/cookie.config';
import { ThrottleModule } from './aplicacion/throttle/throttle.module';
import * as pino from 'pino';
import pinoHttp from 'pino-http';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter(),
  );

  // Aplicar configuración CORS Fastify
  app.register(require('@fastify/cors'), {
    origin: corsConfig.origin,
    methods: corsConfig.methods,
    allowedHeaders: corsConfig.allowedHeaders,
    credentials: corsConfig.credentials,
    maxAge: corsConfig.maxAge,
  });

  // Aplicar configuración de cookies
  app.register(require('@fastify/cookie'));

  // --- S7 Tarea 9.3: Identificador de petición correlacionable (X-Request-Id) ---
  // Generar un X-Request-Id único por petición y agregarlo a la respuesta
  app.use((req, res, next) => {
    const correlationId =
      req.headers['x-request-id'] || require('crypto').randomUUID();
    res.setHeader('X-Request-Id', correlationId);
    // Hacer disponible el correlationId en req para que los handlers lo usen
    (req as any).correlationId = correlationId;
    next();
  });

  // --- S7 Tarea 9.2: Filtro de registro que redige información sensible ---
  // Configurar pino-http con redacción de campos sensibles
  const logger = pinoHttp({
    root: pino,
    logger: {
      level: 'info',
    },
    redact: {
      // Redactar estos campos de cualquier origen
      password: true,
      password: true,
      creditCard: true,
      authorization: true,
      cookie: true,
      setCookie: true,
    },
    mixin: (req) => ({
      // Agregar información contextual a cada log
      requestId: req.headers['x-request-id'] || 'unknown',
      method: req.method,
      ip: req.ip,
    }),
    serializers: pino.HttpSerializerOptions,
  });

  app.use(pinoHttp(logger));

  // Aplicar throttle global: 10 requests por minuto por defecto
  app.useGlobalInterceptors(
    new (require('@nestjs/throttler').ThrottlerGuard)({
      ttl: 60,
      limit: 10,
    }),
  );

  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}

void bootstrap();