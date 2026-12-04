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
        roles_usuario: {
          include: { role: true },
        },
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
      roles: user.roles_usuario.map((ru) => ru.role?.nombre).filter(Boolean),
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

    // Actualizar contraseña
    await this.prisma.usuarios.update({
      where: { id: usuarioId },
      data: { clave: newPassword, debe_cambiar_contrasena: false },
    });

    return { mensaje: 'Contraseña actualizada exitosamente' };
  }

  // S5 Tareas 7.6 y 7.7: Gestión de roles
  async asignarRoles(usuarioId: number, rolIds: number[]) {
    // Validar que todos los roles existen
    const roles = await this.prisma.roles_usuario.findMany({
      where: {
        role_id: {
          in: rolIds,
        },
      },
      include: { role: true },
    });

    if (roles.length !== rolIds.length) {
      throw new UnauthorizedException('Uno o más roles no existen');
    }

    // Actualizar roles del usuario
    await this.prisma.roles_usuario.deleteMany({
      where: { usuario_id: usuarioId },
    });

    // Asignar nuevos roles
    const nuevasAsignaciones = rolIds.map((roleId) =>
      this.prisma.roles_usuario.create({
        data: {
          usuario_id: usuarioId,
          role_id: roleId,
        },
      }),
    );

    return this.prisma.roles_usuario.findMany({
      where: { usuario_id: usuarioId },
      include: { role: true },
    });
  }

  async agregarRol(usuarioId: number, rolId: number) {
    // Verificar que el role existe
    const roleExists = await this.prisma.roles_usuario.findFirst({
      where: { role_id: rolId },
    });

    if (!roleExists) {
      throw new UnauthorizedException('Rol no existe');
    }

    // Verificar que el usuario no ya tenga este rol
    const alreadyHas = await this.prisma.roles_usuario.findFirst({
      where: {
        usuario_id: usuarioId,
        role_id: rolId,
      },
    });

    if (alreadyHas) {
      return { mensaje: 'El usuario ya tiene este rol' };
    }

    // Asignar el rol
    const nuevaAsignacion = await this.prisma.roles_usuario.create({
      data: {
        usuario_id: usuarioId,
        role_id: rolId,
      },
    });

    return { mensaje: 'Rol asignado exitosamente', rol: nuevaAsignacion };
  }

  async quitarRol(usuarioId: number, rolId: number) {
    // Verificar que el usuario tiene este rol
    const tieneRol = await this.prisma.roles_usuario.findFirst({
      where: {
        usuario_id: usuarioId,
        role_id: rolId,
      },
    });

    if (!tieneRol) {
      throw new UnauthorizedException('El usuario no tiene este rol');
    }

    // Eliminar la asignación
    await this.prisma.roles_usuario.delete({
      where: {
        usuario_id_role_id: {
          usuario_id: usuarioId,
          role_id: rolId,
        },
      },
    });

    return { mensaje: 'Rol quitado exitosamente' };
  }

  private async validarClave(password: string, hashAlmacenado: string): Promise<boolean> {
    // En producción: usar Argon2id.compare
    // placeholder para S4/S5
    return password === hashAlmacenado;
  }
}