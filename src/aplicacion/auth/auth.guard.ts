import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { JwtStrategy } from '../dominio/usuarios/jwt-strategy';
import { PrismaService } from '../../infraestructura/persistencia/prisma/prisma.service';
import { jwtVerify } from 'jose';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private prismaService: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers['authorization'];

    if (!authHeader) {
      return false;
    }

    const token = authHeader.startsWith('Bearer ')
      ? authHeader.substring(7)
      : authHeader;

    if (!token) {
      return false;
    }

    try {
      // Verificar y decodificar el JWT usando jose + la secret
      const { payload } = await jwtVerify(
        token,
        new TextEncoder().encode(process.env.JWT_SECRET || 'default-secret-must-change-in-prod'),
      );

      // Validar usuario usando la estrategia JWT (verifica que exista y está activo)
      const user = await this.prismaService.usuarios.findUnique({
        where: { email: (payload as any).email },
      });

      if (!user) {
        return false;
      }

      if (user.debe_cambiar_contrasena) {
        return false; // or throw new UnauthorizedException()
      }

      request.user = {
        id: user.id,
        email: user.email,
        role: user.role.nombre,
      };
      return true;
    } catch (error) {
      // Token inválido, expirado o firma incorrecta
      return false;
    }
  }
}