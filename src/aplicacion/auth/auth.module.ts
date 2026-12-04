import { Module } from '@nestjs/common';
import { JwtStrategy } from '../dominio/usuarios/jwt-strategy';
import { AuthGuard } from './auth.guard';
import { RoleGuard } from './role.guard';
import { PrismaModule } from '../infraestructura/persistencia/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  providers: [JwtStrategy, AuthGuard, RoleGuard],
  exports: [JwtStrategy, AuthGuard, RoleGuard],
})
export class AuthModule {}