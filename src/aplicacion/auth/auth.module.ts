import { Module } from '@nestjs/common';
import { JwtStrategy } from '../../dominio/usuarios/jwt-strategy.js';
import { AuthGuard } from './auth.guard.js';
import { RoleGuard } from './role.guard.js';
import { AuthService } from './auth.service.js';
import { AuthController } from './auth.controller.js';
import { PrismaModule } from '../../infraestructura/persistencia/prisma/prisma.module.js';

@Module({
  imports: [PrismaModule],
  providers: [JwtStrategy, AuthGuard, RoleGuard, AuthService],
  exports: [JwtStrategy, AuthGuard, RoleGuard, AuthService],
  controllers: [AuthController],
})
export class AuthModule {}