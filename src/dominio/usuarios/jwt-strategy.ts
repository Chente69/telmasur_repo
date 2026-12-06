import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../infraestructura/persistencia/prisma/prisma.service.js';

@Injectable()
export class JwtStrategy {
  constructor(private prisma: PrismaService) {}

  async validate(email: string) {
    const user = await this.prisma.usuarios.findUnique({
      where: { email },
      include: { roles_usuario: { include: { roles: true } } },
    });

    if (!user) {
      throw new UnauthorizedException('Usuario no encontrado');
    }

    if (user.debe_cambiar_contrasena) {
      throw new UnauthorizedException('Usuario requiere cambio de contraseA?a');
    }

    return {
      id: user.id,
      email: user.email,
      role: (user as any).roles_usuario?.[0]?.roles?.nombre,
    };
  }
}