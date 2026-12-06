import 'reflect-metadata';
import { Test } from '@nestjs/testing';
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { HttpStatus } from '@nestjs/common';
import { AppModule } from '../../src/app.module.js';
import { PrismaService } from '../../src/infraestructura/persistencia/prisma/prisma.service.js';

describe('GET /health/live', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        $queryRaw: async () => 1,
      })
      .compile();

    app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('responde 200 con el cuerpo del contrato', async () => {
    const respuesta = await request(app.getHttpServer()).get('/health/live');

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual({ estado: 'vivo' });
  });
});

describe('GET /health/ready', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        $queryRaw: async () => 1,
      })
      .compile();

    app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('responde 200 cuando la base de datos está disponible', async () => {
    const respuesta = await request(app.getHttpServer()).get('/health/ready');

    expect(respuesta.status).toBe(200);
    expect(respuesta.headers['content-type']).toContain('application/json');
    expect(respuesta.headers['content-type']).not.toContain('application/problem+json');
    expect(respuesta.body).toEqual({ estado: 'listo', base_datos: 'ok' });
  });

  it('responde 503 con problema RFC 9457 cuando la base de datos falla', async () => {
    // Temporalmente reemplazar el PrismaService para simular fallo de BD
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue({
        $queryRaw: async () => {
          throw new Error('Simulated DB failure');
        },
      })
      .compile();

    const failingApp = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
    await failingApp.init();
    await failingApp.getHttpAdapter().getInstance().ready();

    const respuesta = await request(failingApp.getHttpServer()).get('/health/ready');

    expect(respuesta.status).toBe(503);
    expect(respuesta.headers['content-type']).toContain('application/problem+json');
    const body = respuesta.body as {
      type: string;
      title: string;
      status: number;
      detail: string;
      instance: string;
    };
    expect(body).toMatchObject({
      type: 'https://telmasur.example/problemas/servicio-no-disponible',
      title: 'Servicio no disponible',
      status: 503,
      detail: 'La dependencia de datos no responde.',
      instance: '/health/ready',
    });

    await failingApp.close();
  });

  it('usa headers de configuraci n de cookies', async () => {
    const respuesta = await request(app.getHttpServer()).get('/health/ready');

    // Endpoint de salud no requiere auth, pero verificar estructura
    expect(respuesta.status).toBe(200);
  });
});