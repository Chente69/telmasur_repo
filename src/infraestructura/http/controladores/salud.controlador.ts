import { Controller, Get, Header, HttpCode, HttpException, HttpStatus } from '@nestjs/common';
import { PrismaService } from '../../persistencia/prisma/prisma.service.js';

@Controller('health')
export class SaludControlador {
  constructor(private prisma: PrismaService) {}

  @Get('live')
  @HttpCode(HttpStatus.OK)
  vivo(): { estado: string } {
    return { estado: 'vivo' };
  }

  @Get('ready')
  @HttpCode(HttpStatus.OK)
  @Header('Content-Type', 'application/problem+json')
  async listo(): Promise<{ estado: string; base_datos: string }> {
    try {
      await (this.prisma as any).$queryRaw`SELECT 1`;
      return { estado: 'listo', base_datos: 'ok' };
    } catch {
      throw new HttpException(
        {
          type: 'https://telmasur.example/problemas/servicio-no-disponible',
          title: 'Servicio no disponible',
          status: HttpStatus.SERVICE_UNAVAILABLE,
          detail: 'La dependencia de datos no responde.',
          instance: '/health/ready',
        },
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }
  }
}