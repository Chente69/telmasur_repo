import { Module } from '@nestjs/common';
import { AuthModule } from './aplicacion/auth/auth.module.js';
import { PrismaModule } from './infraestructura/persistencia/prisma/prisma.module.js';
import { SaludControlador } from './infraestructura/http/controladores/salud.controlador.js';
import { UsersModule } from './aplicacion/usuarios/users.module.js';
import { RolesModule } from './aplicacion/roles/roles.module.js';

@Module({
  imports: [AuthModule, PrismaModule, UsersModule, RolesModule],
  controllers: [SaludControlador],
})
export class AppModule {}