import { Controller, Get } from '@nestjs/common';

@Controller('health')
export class SaludControlador {
  @Get('live')
  vivo(): { estado: string } {
    return { estado: 'vivo' };
  }
}
