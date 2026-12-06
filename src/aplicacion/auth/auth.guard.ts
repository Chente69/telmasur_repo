import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { PrismaService } from '../../infraestructura/persistencia/prisma/prisma.service.js';
import { jwtVerify } from 'jose';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private prismaService: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers['authorization'];

    if (!authHeader) return false;

    const token = authHeader.startsWith('Bearer ') ? authHeader.substring(7) : authHeader;
    if (!token) return false;

    try {
      const { payload } = await jwtVerify(
        token,
        new TextEncoder().encode(process.env.JWT_SECRET || 'default-secret-must-change-in-prod'),
      );

      const user = await this.prismaService.usuarios.findUnique({
        where: { email: String((payload as any).email) },
        include: { roles_usuario: { include: { roles: true } } },
      });

      if (!user) return false;
      if (user.debe_cambiar_contrasena) return false;

      request.user = {
        id: user.id,
        email: user.email,
        role: (user as any).roles_usuario?.[0]?.roles?.nombre,
      };
      return true;
    } catch {
      return false;
    }
  }
}