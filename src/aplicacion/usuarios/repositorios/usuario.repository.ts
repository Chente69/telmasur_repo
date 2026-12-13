/**
 * Puerto de persistencia para la capa de aplicación.
 * Implementación real: PrismaUsuarioRepositorio en infraestructura/persistencia.
 *
 * Este interface declara la superficie que users.service necesita de Prisma,
 * sin acoplarse a la librería ni al generado del cliente.
 */
import type { UsuarioDto } from '../dto.js';
import type { AltaUsuario, EdicionUsuario } from '../dto.js';

export interface UsuarioRepositorio {
  listarUsuarios(filtros: {
    pagina?: number;
    porPagina?: number;
    texto?: string;
    estado?: string;
    rol?: string;
  }): Promise<{
    datos: UsuarioDto[];
    meta: { total: number; paginas: number; paginaActual: number };
  }>;

  obtenerUsuario(id: number): Promise<UsuarioDto | null>;
  obtenerPerfil(usuarioId: number): Promise<UsuarioDto | null>;
  crearUsuario(dto: AltaUsuario): Promise<UsuarioDto>;
  actualizarUsuario(id: number, dto: EdicionUsuario): Promise<UsuarioDto>;
  eliminarUsuario(id: number, actorId: number): Promise<void>;
  reemplazarRoles(id: number, rolIds: number[]): Promise<UsuarioDto>;
  agregarRol(usuarioId: number, rolId: number): Promise<void>;
  quitarRol(usuarioId: number, rolId: number): Promise<void>;
  restablecerContrasenaAdmin(usuarioId: number, contrasena: string): Promise<void>;
  cambiarContrasena(
    usuarioId: number,
    contrasenaActual: string,
    contrasenaNueva: string,
    refreshToken?: string,
  ): Promise<{ token_acceso: string; tipo_token: string; expira_en: string }>;
  solicitarRestablecimiento(correo: string): Promise<void>;
  restablecerContrasena(token: string, contrasenaNueva: string): Promise<void>;
  revocarSesiones(usuarioId: number, motivo: string): Promise<void>;
  esAdmin(user: { esta_activo: boolean; roles_usuario: { roles: { nombre: string } }[] }): boolean;
  protegerUltimoAdmin(user: { esta_activo: boolean; roles_usuario: { roles: { nombre: string } }[] }): boolean;
  contarOtrosAdminsActivos(excluirId: number): Promise<number>;
}
