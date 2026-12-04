import { Controller, Get, HttpCode, HttpStatus } from '@nestjs/common';
import { PrismaService } from '../../infraestructura/persistencia/prisma/prisma.service';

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
  async listo(): { estado: string; base_datos: string } {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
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