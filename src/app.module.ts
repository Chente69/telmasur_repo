import { Module } from '@nestjs/common';
import { AuthModule } from './aplicacion/auth/auth.module';
import { PrismaModule } from './infraestructura/persistencia/prisma/prisma.module';
import { SaludControlador } from './infraestructura/http/controladores/salud.controlador';
import { UsersModule } from './aplicacion/usuarios/users.module';
import { RolesModule } from './aplicacion/roles/roles.module';

@Module({
  imports: [AuthModule, PrismaModule, UsersModule, RolesModule],
  controllers: [SaludControlador],
})
export class AppModule {}