import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../infraestructura/persistencia/prisma/prisma.service';

@Injectable()
export class JwtStrategy {
  constructor(private prisma: PrismaService) {}

  async validate(email: string) {
    const user = await this.prisma.usuarios.findUnique({
      where: { email },
    });

    if (!user) {
      throw new UnauthorizedException('Usuario no encontrado');
    }

    if (user.debe_cambiar_contrasena) {
      throw new UnauthorizedException('Usuario requiere cambio de contraseña');
    }

    return {
      id: user.id,
      email: user.email,
      role: user.role.nombre,
    };
  }
}