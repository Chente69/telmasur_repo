/**
 * Puerto de persistencia para la capa de aplicación.
 * Implementación real: PrismaAuthRepositorio en infraestructura/persistencia.
 *
 * Este interface declara la superficie que auth.service necesita de Prisma,
 * sin acoplarse a la librería ni al generado del cliente.
 */
import type { SesionIniciada, TokenAcceso } from '../dto.js';
import type { UsuarioDto } from '../../usuarios/dto.js';

export interface AuthRepositorio {
  iniciarSesion(credenciales: { correo: string; contrasena: string }): Promise<{
    sesion: SesionIniciada;
    refreshToken: string;
  }>;
  renovarSesion(
    csrfToken: string,
    refreshToken?: string,
  ): Promise<{ token: TokenAcceso; refreshToken: string }>;
  cerrarSesion(csrfToken: string, refreshToken?: string): Promise<void>;
  consultarPerfil(usuarioId: number): Promise<UsuarioDto>;
  cambiarContrasena(
    usuarioId: number,
    contrasenaActual: string,
    contrasenaNueva: string,
    refreshToken?: string,
  ): Promise<TokenAcceso>;
  solicitarRestablecimiento(correo: string): Promise<void>;
  restablecerContrasena(token: string, contrasenaNueva: string): Promise<void>;
}
