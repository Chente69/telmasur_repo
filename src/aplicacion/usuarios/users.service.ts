import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../infraestructura/persistencia/prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async obtenerPerfil(usuarioId: number) {
    const user = await this.prisma.usuarios.findUnique({
      where: { id: usuarioId },
      select: {
        id: true,
        primer_nombre: true,
        segundo_nombre: true,
        primer_apellido: true,
        segundo_apellido: true,
        email: true,
        esta_activo: true,
        debe_cambiar_contrasena: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Usuario no encontrado');
    }

    // Si el usuario debe cambiar la contraseña, retornar 403
    if (user.debe_cambiar_contrasena) {
      throw new UnauthorizedException(
        'El usuario debe cambiar su contraseña antes de acceder al perfil',
      );
    }

    return {
      id: user.id,
      primerNombre: user.primer_nombre,
      segundoNombre: user.segundo_nombre,
      primerApellido: user.primer_apellido,
      segundoApellido: user.segundo_apellido,
      email: user.email,
      esActivo: user.esta_activo,
      debeCambiarContrasena: user.debe_cambiar_contrasena,
    };
  }

  async cambiarPassword(
    usuarioId: number,
    oldPassword: string,
    newPassword: string,
  ) {
    // Buscar usuario actual
    const user = await this.prisma.usuarios.findUnique({
      where: { id: usuarioId },
    });

    if (!user) {
      throw new UnauthorizedException('Usuario no encontrado');
    }

    // Verificar contraseña actual
    const passwordValida = await this.validarClave(oldPassword, user.clave);

    if (!passwordValida) {
      throw new UnauthorizedException('La contraseña actual es incorrecta');
    }

    // En producción, hashear la nueva contraseña con Argon2id
    // Por ahora, almacenar tal como viene (placeholder)
    const nuevaClaveHash = newPassword; // En realidad: await argon2.hash(newPassword)

    // Actualizar contraseña
    await this.prisma.usuarios.update({
      where: { id: usuarioId },
      data: { clave: nuevaClaveHash, debe_cambiar_contrasena: false },
    });

    return { mensaje: 'Contraseña actualizada exitosamente' };
  }

  private async validarClave(password: string, hashAlmacenado: string): Promise<boolean> {
    // En producción: usar Argon2id.compare
    // placeholder para S4
    return password === hashAlmacenado;
  }
}