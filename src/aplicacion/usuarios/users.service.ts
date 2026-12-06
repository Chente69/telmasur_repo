import { Injectable, UnauthorizedException } from '@nestjs/common';
import { hash, verify } from '@node-rs/argon2';
import { PrismaService } from '../../infraestructura/persistencia/prisma/prisma.service.js';
import { UserCreateDto, UserUpdateDto } from './dto.js';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async obtenerPerfil(usuarioId: number) {
    const user = await this.prisma.usuarios.findUnique({
      where: { id: usuarioId },
      include: { roles_usuario: { include: { roles: true } } },
    });

    if (!user) {
      throw new UnauthorizedException('Usuario no encontrado');
    }

    if (user.debe_cambiar_contrasena) {
      throw new UnauthorizedException('El usuario debe cambiar su contraseA?a antes de acceder al perfil');
    }

    return {
      id: user.id,
      primerNombre: user.primer_nombre,
      SegundoNombre: user.segundo_nombre,
      primerApellido: user.primer_apellido,
      segundoApellido: user.segundo_apellido,
      email: user.email,
      esActivo: user.esta_activo,
      debeCambiarContrasena: user.debe_cambiar_contrasena,
      roles: (user as any).roles_usuario.map((ru: any) => ru.roles?.nombre).filter(Boolean),
    };
  }

  async cambiarPassword(usuarioId: number, oldPassword: string, newPassword: string) {
    const user = await this.prisma.usuarios.findUnique({ where: { id: usuarioId } });
    if (!user) throw new UnauthorizedException('Usuario no encontrado');

    const passwordValida = await this.validarClave(oldPassword, user.clave);
    if (!passwordValida) throw new UnauthorizedException('La contraseA?a actual es incorrecta');

    const claveHash = await hash(newPassword);
    await this.prisma.usuarios.update({
      where: { id: usuarioId },
      data: { clave: claveHash, debe_cambiar_contrasena: false },
    });

    return { mensaje: 'ContraseA?a actualizada exitosamente' };
  }

  async asignarRoles(usuarioId: number, rolIds: number[]) {
    const roles = await this.prisma.roles.findMany({ where: { id: { in: rolIds } } });
    if (roles.length !== rolIds.length) {
      throw new UnauthorizedException('Uno o mA?s roles no existen');
    }

    await this.prisma.roles_usuario.deleteMany({ where: { usuario_id: usuarioId } });
    if (rolIds.length > 0) {
      await this.prisma.roles_usuario.createMany({
        data: rolIds.map((roleId) => ({ usuario_id: usuarioId, role_id: roleId })),
      });
    }

    return this.prisma.roles_usuario.findMany({
      where: { usuario_id: usuarioId },
      include: { roles: true },
    });
  }

  async agregarRol(usuarioId: number, rolId: number) {
    const role = await this.prisma.roles.findUnique({ where: { id: rolId } });
    if (!role) throw new UnauthorizedException('Rol no existe');

    const alreadyHas = await this.prisma.roles_usuario.findFirst({
      where: { usuario_id: usuarioId, role_id: rolId },
    });
    if (alreadyHas) return { mensaje: 'El usuario ya tiene este rol' };

    await this.prisma.roles_usuario.create({ data: { usuario_id: usuarioId, role_id: rolId } });
    return { mensaje: 'Rol asignado exitosamente' };
  }

  async quitarRol(usuarioId: number, rolId: number) {
    const tieneRol = await this.prisma.roles_usuario.findFirst({
      where: { usuario_id: usuarioId, role_id: rolId },
    });
    if (!tieneRol) throw new UnauthorizedException('El usuario no tiene este rol');

    await this.prisma.roles_usuario.delete({
      where: { usuario_id_role_id: { usuario_id: usuarioId, role_id: rolId } },
    });

    return { mensaje: 'Rol quitado exitosamente' };
  }

  async listarUsuarios(pagina = 1, porPagina = 20, buscar?: string) {
    const where: any = { esta_activo: true };
    if (buscar) {
      where.OR = [
        { primer_nombre: { contains: buscar } },
        { segundo_nombre: { contains: buscar } },
        { primer_apellido: { contains: buscar } },
        { segundo_apellido: { contains: buscar } },
        { email: { contains: buscar } },
      ];
    }

    const skip = (pagina - 1) * porPagina;
    const [data, total] = await Promise.all([
      this.prisma.usuarios.findMany({
        where,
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
        skip,
        take: porPagina,
        orderBy: { email: 'asc' },
      }),
      this.prisma.usuarios.count({ where }),
    ]);

    return {
      data,
      meta: { total, pagina, porPagina, totalPages: Math.ceil(total / porPagina) },
    };
  }

  async obtenerUsuario(id: number) {
    const user = await this.prisma.usuarios.findUnique({
      where: { id },
      include: { roles_usuario: { include: { roles: true } } },
    });

    if (!user) throw new UnauthorizedException('Usuario no encontrado');

    return {
      id: user.id,
      primerNombre: user.primer_nombre,
      SegundoNombre: user.segundo_nombre,
      primerApellido: user.primer_apellido,
      segundoApellido: user.segundo_apellido,
      email: user.email,
      estaActivo: user.esta_activo,
      debeCambiarContrasena: user.debe_cambiar_contrasena,
      roles: (user as any).roles_usuario.map((ru: any) => ru.roles?.nombre).filter(Boolean),
    };
  }

  async crearUsuario(createDto: UserCreateDto) {
    const emailExistente = await this.prisma.usuarios.findFirst({ where: { email: createDto.email } });
    if (emailExistente) throw new UnauthorizedException('El email ya estA? registrado');

    const rolIds = createDto.rolIds ?? [];
    if (rolIds.length > 0) {
      const rolesValidos = await this.prisma.roles.findMany({ where: { id: { in: rolIds } } });
      if (rolesValidos.length !== rolIds.length) {
        throw new UnauthorizedException('Uno o mA?s roles no existen');
      }
    }

    const claveHash = await hash(createDto.clave);
    const usuario = await this.prisma.usuarios.create({
      data: {
        primer_nombre: createDto.primerNombre,
        segundo_nombre: createDto.segundoNombre ?? null,
        primer_apellido: createDto.primerApellido,
        segundo_apellido: createDto.segundoApellido ?? null,
        email: createDto.email,
        clave: claveHash,
        esta_activo: true,
        debe_cambiar_contrasena: true,
      },
    });

    if (rolIds.length > 0) {
      await this.prisma.roles_usuario.createMany({
        data: rolIds.map((roleId) => ({ usuario_id: usuario.id, role_id: roleId })),
      });
    }

    return {
      id: usuario.id,
      mensaje: 'Usuario creado exitosamente. Se requiere cambio de contraseA?a inicial.',
      debeCambiarContrasena: true,
    };
  }

  async actualizarUsuario(id: number, updateDto: UserUpdateDto) {
    const usuarioExistente = await this.prisma.usuarios.findUnique({ where: { id } });
    if (!usuarioExistente) throw new UnauthorizedException('Usuario no encontrado');

    const datosActualizacion: any = {};
    if (updateDto.primerNombre !== undefined) datosActualizacion.primer_nombre = updateDto.primerNombre;
    if (updateDto.segundoNombre !== undefined) datosActualizacion.segundo_nombre = updateDto.segundoNombre;
    if (updateDto.primerApellido !== undefined) datosActualizacion.primer_apellido = updateDto.primerApellido;
    if (updateDto.segundoApellido !== undefined) datosActualizacion.segundo_apellido = updateDto.segundoApellido;
    if (updateDto.email !== undefined) {
      const emailExistente = await this.prisma.usuarios.findFirst({
        where: { email: updateDto.email, NOT: { id } },
      });
      if (emailExistente) throw new UnauthorizedException('El email ya estA? registrado por otro usuario');
      datosActualizacion.email = updateDto.email;
    }
    if (updateDto.clave !== undefined) datosActualizacion.clave = await hash(updateDto.clave);
    if (updateDto.estaActivo !== undefined) datosActualizacion.esta_activo = updateDto.estaActivo;

    const usuario = await this.prisma.usuarios.update({ where: { id }, data: datosActualizacion });
    return { id: usuario.id, mensaje: 'Usuario actualizado exitosamente' };
  }

  async eliminarUsuario(id: number) {
    const usuario = await this.prisma.usuarios.findUnique({ where: { id } });
    if (!usuario) throw new UnauthorizedException('Usuario no encontrado');

    await this.prisma.usuarios.delete({ where: { id } });
    return { mensaje: 'Usuario eliminado exitosamente' };
  }

  private async validarClave(password: string, hashAlmacenado: string): Promise<boolean> {
    try {
      return await verify(hashAlmacenado, password);
    } catch {
      return false;
    }
  }
}