import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { AppModule } from './app.module.js';
import { corsConfig } from './infraestructura/config/cors.config';
import { cookieSettings } from './infraestructura/config/cookie.config';
import { ThrottleModule } from './aplicacion/throttle/throttle.module';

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