import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../../infraestructura/persistencia/prisma/prisma.service.js';

@Injectable()
export class RolesService {
  constructor(private prisma: PrismaService) {}

  async listarRoles() {
    const roles = await (this.prisma as any).roles.findMany({
      orderBy: { nombre: 'asc' },
    });

    return {
      datos: roles.map((r: any) => ({
        id: r.id,
        nombre: r.nombre,
        descripcion: r.descripcion,
        creado_en: r.creado_en,
        actualizado_en: r.actualizado_en,
      })),
    };
  }

  async crearRol(nombre: string, descripcion?: string) {
    const nombreNormalizado = nombre.toUpperCase().trim();

    const rolExistente = await (this.prisma as any).roles.findFirst({
      where: { nombre: nombreNormalizado },
    });

    if (rolExistente) {
      if (rolExistente.nombre === 'ADMIN') {
        throw new ConflictException('No se puede crear un rol con el nombre ADMIN (ya existe)');
      }
      throw new ConflictException(`Ya existe un rol con el nombre ${nombreNormalizado}`);
    }

    const rol = await (this.prisma as any).roles.create({
      data: {
        nombre: nombreNormalizado,
        descripcion: descripcion?.trim() ?? null,
      },
    });

    return rol;
  }

  async consultarRol(id: number) {
    const rol = await (this.prisma as any).roles.findFirst({ where: { id } });
    if (!rol) throw new NotFoundException(`Rol con ID ${id} no encontrado`);
    return rol;
  }

  async editarRol(id: number, nombre: string, descripcion: string) {
    const rolExistente = await (this.prisma as any).roles.findFirst({ where: { id } });
    if (!rolExistente) throw new NotFoundException(`Rol con ID ${id} no encontrado`);

    if (rolExistente.nombre === 'ADMIN' && nombre.toUpperCase() !== 'ADMIN') {
      throw new ConflictException('No se puede cambiar el nombre del rol ADMIN');
    }

    if (nombre.toUpperCase() !== rolExistente.nombre) {
      const duplicado = await (this.prisma as any).roles.findFirst({
        where: { nombre: nombre.toUpperCase(), NOT: { id } },
      });
      if (duplicado) {
        throw new ConflictException(`Ya existe un rol con el nombre ${nombre.toUpperCase()}`);
      }
    }

    return (this.prisma as any).roles.update({
      where: { id },
      data: {
        nombre: nombre.toUpperCase().trim(),
        descripcion: descripcion?.trim() ?? null,
      },
    });
  }

  async eliminarRol(id: number) {
    const rolExistente = await (this.prisma as any).roles.findFirst({ where: { id } });
    if (!rolExistente) throw new NotFoundException(`Rol con ID ${id} no encontrado`);

    const tieneUsuarios = await (this.prisma as any).roles_usuario.count({ where: { role_id: id } });
    if (tieneUsuarios > 0) {
      throw new ConflictException(
        `No se puede eliminar el rol ${rolExistente.nombre} porque tiene ${tieneUsuarios} usuario(s) asignado(s)`,
      );
    }

    await (this.prisma as any).roles.delete({ where: { id } });
    return { mensaje: `Rol ${rolExistente.nombre} eliminado exitosamente` };
  }
}