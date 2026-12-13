/**
 * Puerto de persistencia para la capa de aplicación.
 * Implementación real: PrismaRolesRepositorio en infraestructura/persistencia.
 *
 * Este interface declara la superficie que roles.service necesita de Prisma,
 * sin acoplarse a la librería ni al generado del cliente.
 *
 * Los tipos inline replican la forma plana que roles.service devuelve al
 * mapear filas de Prisma a objetos de dominio.
 */
export interface RolesRepositorio {
  listarRoles(): Promise<{
    id: number;
    nombre: string;
    descripcion?: string;
    creado_en: Date;
    actualizado_en: Date;
  }[]>;
  crearRol(nombre: string, descripcion?: string): Promise<{
    id: number;
    nombre: string;
    descripcion?: string;
    creado_en: Date;
    actualizado_en: Date;
  }>;
  consultarRol(id: number): Promise<{
    id: number;
    nombre: string;
    descripcion?: string;
    creado_en: Date;
    actualizado_en: Date;
  } | null>;
  editarRol(id: number, nombre: string, descripcion: string): Promise<{
    id: number;
    nombre: string;
    descripcion?: string;
    creado_en: Date;
    actualizado_en: Date;
  }>;
  eliminarRol(id: number): Promise<{ id: number }>;
}
