import { Module } from '@nestjs/common';
import { SaludControlador } from './infraestructura/http/controladores/salud.controlador.js';

@Module({
  controllers: [SaludControlador],
})
export class AppModule {}
