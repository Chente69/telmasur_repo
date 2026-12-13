import { Module } from '@nestjs/common';
import { AuthGuard, SesionGuard } from './auth.guard.js';
import { RoleGuard } from './role.guard.js';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { PrismaModule } from '../../infraestructura/persistencia/prisma/prisma.module.js';
import { UsersModule } from '../usuarios/users.module.js';

@Module({
  imports: [PrismaModule, UsersModule],
  providers: [AuthGuard, SesionGuard, RoleGuard, AuthService],
  exports: [AuthGuard, SesionGuard, RoleGuard, AuthService],
  controllers: [AuthController],
})
export class AuthModule {}
