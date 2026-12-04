import { Injectable, UnauthorizedException, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../infraestructura/persistencia/prisma/prisma.service';

@Injectable()
export class RolesService {
  constructor(private prisma: PrismaService) {}

  async listarRoles() {
    // Catálogo corto, sin paginar, orden ascendente por nombre
    const roles = await this.prisma.roles.findMany({
      where: {
        '@schema': 'admin_schema',
      },
      orderBy: {
        nombre: 'asc',
      },
    });

    return {
      datos: roles.map((r) => ({
        id: r.id,
        nombre: r.nombre,
        descripcion: r.descripcion,
        creado_en: r.creado_en,
        actualizado_en: r.actualizado_en,
      })),
    };
  }

  async crearRol(nombre: string, descripcion?: string) {
    // Normalizar nombre a mayúsculas
    const nombreNormalizado = nombre.toUpperCase().trim();

    // Verificar que el rol no existe (usando upper(nombre) para unicidad)
    const rolExistente = await this.prisma.roles.findFirst({
      where: {
        '@schema': 'admin_schema',
        nombre: nombreNormalizado,
      },
    });

    if (rolExistente) {
      // Si el rol existente es ADMIN, no permitir ningún cambio
      if (rolExistente.nombre === 'ADMIN') {
        throw new ConflictException(
          'No se puede crear un rol con el nombre ADMIN (ya existe)',
        );
      }
      throw new ConflictException(
        `Ya existe un rol con el nombre ${nombreNormalizado}`,
      );
    }

    const rol = await this.prisma.roles.create({
      where: {
        '@schema': 'admin_schema',
        nombre: nombreNormalizado,
      },
      data: {
        nombre: nombreNormalizado,
        descripcion: descripcion?.trim(),
      },
    });

    return {
      id: rol.id,
      nombre: rol.nombre,
      descripcion: rol.descripcion,
      creado_en: rol.creado_en,
      actualizado_en: rol.actualizado_en,
    };
  }

  async consultarRol(id: number) {
    const rol = await this.prisma.roles.findFirst({
      where: {
        id: id,
        '@schema': 'admin_schema',
      },
    });

    if (!rol) {
      throw new NotFoundException(`Rol con ID ${id} no encontrado`);
    }

    return {
      id: rol.id,
      nombre: rol.nombre,
      descripcion: rol.descripcion,
      creado_en: rol.creado_en,
      actualizado_en: rol.actualizado_en,
    };
  }

  async editarRol(id: number, nombre: string, descripcion: string) {
    // Verificar que el rol existe
    const rolExistente = await this.prisma.roles.findFirst({
      where: {
        id: id,
        '@schema': 'admin_schema',
      },
    });

    if (!rolExistente) {
      throw new NotFoundException(`Rol con ID ${id} no encontrado`);
    }

    // Proteger el rol ADMIN de renombrarse
    if (rolExistente.nombre === 'ADMIN' && nombre.toUpperCase() !== 'ADMIN') {
      throw new ConflictException(
        'No se puede cambiar el nombre del rol ADMIN',
      );
    }

    // Verificar unicidad del nuevo nombre (excepto si es el mismo nombre actual)
    if (nombre.toUpperCase() !== rolExistente.nombre) {
      const duplicado = await this.prisma.roles.findFirst({
        where: {
          '@schema': 'admin_schema',
          nombre: nombre.toUpperCase(),
          NOT: { id: id },
        },
      });

      if (duplicado) {
        throw new ConflictException(
          `Ya existe un rol con el nombre ${nombre.toUpperCase()}`,
        );
      }
    }

    const rolActualizado = await this.prisma.roles.update({
      where: {
        id: id,
        '@schema': 'admin_schema',
      },
      data: {
        nombre: nombre.toUpperCase().trim(),
        descripcion: descripcion?.trim(),
      },
    });

    return {
      id: rolActualizado.id,
      nombre: rolActualizado.nombre,
      descripcion: rolActualizado.descripcion,
      creado_en: rolActualizado.creado_en,
      actualizado_en: rolActualizado.actualizado_en,
    };
  }

  async eliminarRol(id: number) {
    // Verificar que el rol existe
    const rolExistente = await this.prisma.roles.findFirst({
      where: {
        id: id,
        '@schema': 'admin_schema',
      },
    });

    if (!rolExistente) {
      throw new NotFoundException(`Rol con ID ${id} no encontrado`);
    }

    // Verificar que no tiene usuarios asignados
    const tieneUsuarios = await this.prisma.roles_usuario.count({
      where: {
        role_id: id,
      },
    });

    if (tieneUsuarios > 0) {
      throw new ConflictException(
        `No se puede eliminar el rol ${rolExistente.nombre} porque tiene ${tieneUsuarios} usuario(s) asignado(s)`,
      );
    }

    await this.prisma.roles.delete({
      where: {
        id: id,
        '@schema': 'admin_schema',
      },
    });

    return {
      mensaje: `Rol ${rolExistente.nombre} eliminado exitosamente`,
    };
  }
}