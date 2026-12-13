import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { hash, verify } from '@node-rs/argon2';
import { PrismaService } from '../../infraestructura/persistencia/prisma/prisma.service.js';
import {
  AltaUsuario,
  EdicionUsuario,
  PaginaUsuariosDto,
  UsuarioDto,
} from './dto.js';

const INCLUDE_ROLES = { roles_usuario: { include: { roles: true } } } as const;

/** Forma del usuario con sus roles, tal como la devuelven las consultas con INCLUDE_ROLES. */
interface UsuarioConRoles {
  id: number;
  email: string;
  primer_nombre: string;
  segundo_nombre: string | null;
  primer_apellido: string;
  segundo_apellido: string | null;
  esta_activo: boolean;
  debe_cambiar_contrasena: boolean;
  creado_en: Date;
  actualizado_en: Date;
  roles_usuario: Array<{
    roles: { id: number; nombre: string } | null;
  }>;
}

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  private mapearUsuario(user: UsuarioConRoles): UsuarioDto {
    return {
      id: user.id,
      correo: user.email,
      primer_nombre: user.primer_nombre,
      segundo_nombre: user.segundo_nombre,
      primer_apellido: user.primer_apellido,
      segundo_apellido: user.segundo_apellido,
      esta_activo: user.esta_activo,
      debe_cambiar_contrasena: user.debe_cambiar_contrasena,
      roles: (user.roles_usuario ?? []).flatMap((ru) =>
        ru.roles ? [{ id: ru.roles.id, nombre: ru.roles.nombre }] : [],
      ),
      creado_en: user.creado_en.toISOString(),
      actualizado_en: user.actualizado_en.toISOString(),
    };
  }

  private async obtenerEntidad(id: number) {
    const user = await this.prisma.usuarios.findUnique({
      where: { id },
      include: INCLUDE_ROLES,
    });

    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }

    return user;
  }

  private async contarOtrosAdminsActivos(excluirId: number) {
    return this.prisma.usuarios.count({
      where: {
        id: { not: excluirId },
        esta_activo: true,
        roles_usuario: { some: { roles: { nombre: 'ADMIN' } } },
      },
    });
  }

  private esAdmin(user: UsuarioConRoles) {
    return (user.roles_usuario ?? []).some((ru) => ru.roles?.nombre === 'ADMIN');
  }

  private async protegerUltimoAdmin(user: UsuarioConRoles) {
    if (!user.esta_activo || !this.esAdmin(user)) return;
    const otros = await this.contarOtrosAdminsActivos(user.id);
    if (otros === 0) {
      throw new ConflictException(
        'No se puede dejar al sistema sin un administrador activo',
      );
    }
  }

  async listarUsuarios(filtros: {
    pagina?: number;
    porPagina?: number;
    texto?: string;
    estado?: string;
    rol?: string;
  }): Promise<PaginaUsuariosDto> {
    const pagina = filtros.pagina && filtros.pagina > 0 ? filtros.pagina : 1;
    const porPagina =
      filtros.porPagina && filtros.porPagina > 0 ? Math.min(filtros.porPagina, 100) : 20;

    const texto = filtros.texto;
    const rol = filtros.rol;
    const where = {
      ...(filtros.estado === 'activo' || filtros.estado === 'inactivo'
        ? { esta_activo: filtros.estado === 'activo' }
        : {}),
      ...(texto
        ? {
            AND: [
              {
                OR: [
                  { primer_nombre: { contains: texto, mode: 'insensitive' as const } },
                  { segundo_nombre: { contains: texto, mode: 'insensitive' as const } },
                  { primer_apellido: { contains: texto, mode: 'insensitive' as const } },
                  { segundo_apellido: { contains: texto, mode: 'insensitive' as const } },
                  { email: { contains: texto, mode: 'insensitive' as const } },
                ],
              },
            ],
          }
        : {}),
      ...(rol
        ? {
            roles_usuario: {
              some: { roles: { nombre: { equals: rol, mode: 'insensitive' as const } } },
            },
          }
        : {}),
    };

    const skip = (pagina - 1) * porPagina;
    const [data, total] = await Promise.all([
      this.prisma.usuarios.findMany({
        where,
        include: INCLUDE_ROLES,
        skip,
        take: porPagina,
        orderBy: { email: 'asc' },
      }),
      this.prisma.usuarios.count({ where }),
    ]);

    return {
      datos: data.map((u) => this.mapearUsuario(u)),
      meta: { pagina, por_pagina: porPagina, total },
    };
  }

  async obtenerUsuario(id: number): Promise<UsuarioDto> {
    const user = await this.obtenerEntidad(id);
    return this.mapearUsuario(user);
  }

  async obtenerPerfil(usuarioId: number): Promise<UsuarioDto> {
    const user = await this.obtenerEntidad(usuarioId);
    return this.mapearUsuario(user);
  }

  async crearUsuario(dto: AltaUsuario): Promise<UsuarioDto> {
    const correo = dto.correo?.trim().toLowerCase();
    const existente = await this.prisma.usuarios.findFirst({ where: { email: correo } });
    if (existente) {
      throw new ConflictException('El correo ya está registrado');
    }

    const rolIds = [...new Set(dto.roles ?? [])];
    if (rolIds.length > 0) {
      const roles = await this.prisma.roles.findMany({ where: { id: { in: rolIds } } });
      if (roles.length !== rolIds.length) {
        throw new NotFoundException('Uno o más roles no existen');
      }
    }

    const claveHash = await hash(dto.contrasena_temporal);
    const usuario = await this.prisma.usuarios.create({
      data: {
        primer_nombre: dto.primer_nombre.trim(),
        segundo_nombre: dto.segundo_nombre?.trim() || null,
        primer_apellido: dto.primer_apellido.trim(),
        segundo_apellido: dto.segundo_apellido?.trim() || null,
        email: correo!,
        clave: claveHash,
        esta_activo: true,
        debe_cambiar_contrasena: true,
        roles_usuario: {
          create: rolIds.map((roleId) => ({ role_id: roleId })),
        },
      },
      include: INCLUDE_ROLES,
    });

    return this.mapearUsuario(usuario);
  }

  async actualizarUsuario(id: number, dto: EdicionUsuario): Promise<UsuarioDto> {
    const existente = await this.obtenerEntidad(id);

    const correo = dto.correo?.trim().toLowerCase();
    const duplicado = await this.prisma.usuarios.findFirst({
      where: { email: correo, NOT: { id } },
    });
    if (duplicado) {
      throw new ConflictException('El correo ya está registrado por otro usuario');
    }

    if (existente.esta_activo && dto.esta_activo === false) {
      await this.protegerUltimoAdmin(existente);
    }

    const usuario = await this.prisma.usuarios.update({
      where: { id },
      data: {
        primer_nombre: dto.primer_nombre.trim(),
        segundo_nombre: dto.segundo_nombre?.trim() || null,
        primer_apellido: dto.primer_apellido.trim(),
        segundo_apellido: dto.segundo_apellido?.trim() || null,
        email: correo!,
        esta_activo: dto.esta_activo,
        actualizado_en: new Date(),
      },
      include: INCLUDE_ROLES,
    });

    if (!dto.esta_activo) {
      await this.revocarSesiones(id, 'CAMBIO_CONTRASENA');
    }

    return this.mapearUsuario(usuario);
  }

  async eliminarUsuario(id: number, actorId: number): Promise<void> {
    if (id === actorId) {
      throw new ForbiddenException('No se puede eliminar la propia cuenta');
    }

    const existente = await this.obtenerEntidad(id);
    await this.protegerUltimoAdmin(existente);

    await this.prisma.$transaction([
      this.prisma.tokens_renovacion.deleteMany({ where: { usuario_id: id } }),
      this.prisma.tokens_restablecimiento.deleteMany({ where: { usuario_id: id } }),
      this.prisma.roles_usuario.deleteMany({ where: { usuario_id: id } }),
      this.prisma.usuarios.delete({ where: { id } }),
    ]);
  }

  async reemplazarRoles(id: number, rolIds: number[]): Promise<UsuarioDto> {
    const existente = await this.obtenerEntidad(id);
    const unicos = [...new Set(rolIds ?? [])];

    if (unicos.length > 0) {
      const roles = await this.prisma.roles.findMany({ where: { id: { in: unicos } } });
      if (roles.length !== unicos.length) {
        throw new NotFoundException('Uno o más roles no existen');
      }
    }

    const conservaAdmin = await this.prisma.roles.findFirst({
      where: { id: { in: unicos }, nombre: 'ADMIN' },
    });
    if (!conservaAdmin) {
      await this.protegerUltimoAdmin(existente);
    }

    await this.prisma.$transaction([
      this.prisma.roles_usuario.deleteMany({ where: { usuario_id: id } }),
      ...(unicos.length > 0
        ? [
            this.prisma.roles_usuario.createMany({
              data: unicos.map((roleId) => ({ usuario_id: id, role_id: roleId })),
            }),
          ]
        : []),
    ]);

    return this.obtenerUsuario(id);
  }

  async agregarRol(usuarioId: number, rolId: number): Promise<void> {
    await this.obtenerEntidad(usuarioId);

    const rol = await this.prisma.roles.findUnique({ where: { id: rolId } });
    if (!rol) {
      throw new NotFoundException('Rol no encontrado');
    }

    const yaAsignado = await this.prisma.roles_usuario.findFirst({
      where: { usuario_id: usuarioId, role_id: rolId },
    });
    if (yaAsignado) return;

    await this.prisma.roles_usuario.create({
      data: { usuario_id: usuarioId, role_id: rolId },
    });
  }

  async quitarRol(usuarioId: number, rolId: number): Promise<void> {
    const usuario = await this.obtenerEntidad(usuarioId);

    const rol = await this.prisma.roles.findUnique({ where: { id: rolId } });
    if (!rol) {
      throw new NotFoundException('Rol no encontrado');
    }

    const asignado = await this.prisma.roles_usuario.findFirst({
      where: { usuario_id: usuarioId, role_id: rolId },
    });
    if (!asignado) return;

    if (rol.nombre === 'ADMIN') {
      await this.protegerUltimoAdmin(usuario);
    }

    await this.prisma.roles_usuario.delete({
      where: { usuario_id_role_id: { usuario_id: usuarioId, role_id: rolId } },
    });
  }

  async restablecerContrasenaAdmin(usuarioId: number, contrasena: string): Promise<void> {
    await this.obtenerEntidad(usuarioId);

    const claveHash = await hash(contrasena);
    await this.prisma.usuarios.update({
      where: { id: usuarioId },
      data: {
        clave: claveHash,
        debe_cambiar_contrasena: true,
        actualizado_en: new Date(),
      },
    });

    await this.revocarSesiones(usuarioId, 'RESTABLECIMIENTO');
  }

  async cambiarContrasena(
    usuarioId: number,
    contrasenaActual: string,
    contrasenaNueva: string,
    familiaExcluir?: string | null,
  ): Promise<UsuarioDto> {
    const user = await this.prisma.usuarios.findUnique({ where: { id: usuarioId } });
    if (!user) {
      throw new UnauthorizedException('Usuario no encontrado');
    }

    const valida = await this.validarClave(contrasenaActual, user.clave);
    if (!valida) {
      throw new UnauthorizedException('La contraseña actual es incorrecta');
    }

    if (contrasenaActual === contrasenaNueva) {
      throw new ConflictException('La nueva contraseña debe ser distinta de la actual');
    }

    const claveHash = await hash(contrasenaNueva);
    await this.prisma.usuarios.update({
      where: { id: usuarioId },
      data: {
        clave: claveHash,
        debe_cambiar_contrasena: false,
        actualizado_en: new Date(),
      },
    });

    await this.prisma.$transaction([
      this.prisma.tokens_renovacion.updateMany({
        where: {
          usuario_id: usuarioId,
          revocado_en: null,
          ...(familiaExcluir ? { familia_id: { not: familiaExcluir } } : {}),
        },
        data: { revocado_en: new Date(), motivo_revocacion: 'CAMBIO_CONTRASENA' },
      }),
      this.prisma.tokens_restablecimiento.updateMany({
        where: { usuario_id: usuarioId, usado_en: null, invalidado_en: null },
        data: { invalidado_en: new Date() },
      }),
    ]);

    return this.obtenerUsuario(usuarioId);
  }

  async revocarSesiones(usuarioId: number, motivo: string): Promise<void> {
    await this.prisma.tokens_renovacion.updateMany({
      where: { usuario_id: usuarioId, revocado_en: null },
      data: { revocado_en: new Date(), motivo_revocacion: motivo },
    });
    await this.prisma.tokens_restablecimiento.updateMany({
      where: { usuario_id: usuarioId, usado_en: null, invalidado_en: null },
      data: { invalidado_en: new Date() },
    });
  }

  private async validarClave(password: string, hashAlmacenado: string): Promise<boolean> {
    try {
      return await verify(hashAlmacenado, password);
    } catch {
      return false;
    }
  }
}
