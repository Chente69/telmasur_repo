import { Module } from '@nestjs/common';
import { JwtStrategy } from '../dominio/usuarios/jwt-strategy';
import { AuthGuard } from './auth.guard';
import { RoleGuard } from './role.guard';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { PrismaModule } from '../infraestructura/persistencia/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [JwtStrategy, AuthGuard, RoleGuard, AuthService],
  exports: [JwtStrategy, AuthGuard, RoleGuard, AuthService],
  controllers: [AuthController],
})
export class AuthModule {}