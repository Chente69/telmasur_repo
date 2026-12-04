import { Module } from '@nestjs/common';
import { AuthModule } from './aplicacion/auth/auth.module';
import { PrismaModule } from './infraestructura/persistencia/prisma/prisma.module';
import { SaludControlador } from './infraestructura/http/controladores/salud.controlador';
import { UsersModule } from './aplicacion/usuarios/users.module';

@Module({
  imports: [AuthModule, PrismaModule, UsersModule],
  controllers: [SaludControlador],
})
export class AppModule {}