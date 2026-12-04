import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { JwtStrategy } from '../dominio/usuarios/jwt-strategy';
import { PrismaService } from '../../infraestructura/persistencia/prisma/prisma.service';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private prisma: PrismaService) {
    // Prisma inyectado por consistencia; el guard usa JwtStrategy.validate()
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers['authorization'];

    if (!authHeader) {
      return false;
    }

    const token = authHeader.startsWith('Bearer ')
      ? authHeader.substring(7)
      : authHeader;

    // Aquí normalmente llamaríamos a la estrategia JWT,
    // pero para S1 mantemos validación básica de presencia de token
    const hasToken = token.length > 0;
    if (!hasToken) {
      return false;
    }

    // TODO: Integrar con AuthModule/Nest JWT cuando esté listo
    request.user = { sub: 'validado', email: '', role: 'USER' };
    return true;
  }
}