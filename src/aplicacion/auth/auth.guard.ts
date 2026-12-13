import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { PrismaService } from '../../infraestructura/persistencia/prisma/prisma.service.js';
import { jwtVerify } from 'jose';
import type { PeticionEntrante, UsuarioAutenticado } from './tipos-sesion.js';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(protected prismaService: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    return this.validar(context, true);
  }

  protected async validar(
    context: ExecutionContext,
    exigirCambioResuelto: boolean,
  ): Promise<boolean> {
    const request = context.switchToHttp().getRequest<PeticionEntrante>();
    const authHeader = request.headers['authorization'];

    if (!authHeader) return false;

    const token = authHeader.startsWith('Bearer ') ? authHeader.substring(7) : authHeader;
    if (!token) return false;

    try {
      const { payload } = await jwtVerify(
        token,
        new TextEncoder().encode(process.env.JWT_SECRET || 'default-secret-must-change-in-prod'),
      );

      const usuarioId = Number(payload.sub);
      if (!Number.isFinite(usuarioId)) return false;

      const user = await this.prismaService.usuarios.findUnique({
        where: { id: usuarioId },
        include: { roles_usuario: { include: { roles: true } } },
      });

      if (!user || !user.esta_activo) return false;
      if (exigirCambioResuelto && user.debe_cambiar_contrasena) return false;

      const roles = user.roles_usuario
        .map((ru) => ru.roles?.nombre)
        .filter((nombre): nombre is string => nombre !== undefined);

      const usuario: UsuarioAutenticado = {
        id: user.id,
        email: user.email,
        role: roles[0],
        roles,
        debe_cambiar_contrasena: user.debe_cambiar_contrasena,
      };
      request.user = usuario;
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Guard para las rutas del propio perfil: exige un token válido pero permite
 * operar aunque el usuario tenga pendiente el cambio obligatorio de contraseña.
 */
@Injectable()
export class SesionGuard extends AuthGuard {
  override async canActivate(context: ExecutionContext): Promise<boolean> {
    return this.validar(context, false);
  }
}
