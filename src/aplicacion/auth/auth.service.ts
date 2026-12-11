import { Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import { hash, verify } from '@node-rs/argon2';
import { PrismaService } from '../../infraestructura/persistencia/prisma/prisma.service.js';
import { Credenciales, SesionIniciada, TokenAcceso } from './dto.js';

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService) {}

  async login(loginDto: Credenciales) {
    const { correo, contrasena } = loginDto;

    const user = await this.prisma.usuarios.findUnique({
      where: { email: correo },
      include: { roles_usuario: { include: { roles: true } } },
    });

    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const passwordValida = await this.validarClave(contrasena, user.clave);
    if (!passwordValida) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (!user.esta_activo) {
      throw new UnauthorizedException('Cuenta desactivada');
    }

    const accessToken = await this.generarAcceso(user.id, user.email);
    const refreshToken = await this.generarRefreshToken(user.id);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        role: (user as any).roles_usuario?.[0]?.roles?.nombre,
      },
    };
  }

  async iniciarSesion(credenciales: Credenciales): Promise<SesionIniciada> {
    const { correo, contrasena } = credenciales;

    const user = await this.prisma.usuarios.findUnique({
      where: { email: correo },
      include: { roles_usuario: { include: { roles: true } } },
    });

    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    const passwordValida = await this.validarClave(contrasena, user.clave);
    if (!passwordValida) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    if (!user.esta_activo) {
      throw new UnauthorizedException('Cuenta desactivada');
    }

    const accessToken = await this.generarAcceso(user.id, user.email);
    const refreshToken = await this.generarRefreshToken(user.id);
    const csrf = randomUUID(); // Token CSRF generado para esta sesión

    // Construir el objeto SesionIniciada según el contrato
    const sesion: SesionIniciada = {
      token_acceso: accessToken,
      tipo_token: 'Bearer' as const,
      expira_en: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      csrf_token: csrf,
      usuario: {
        id: user.id,
        correo: user.email,
        primer_nombre: user.primer_nombre,
        segundo_nombre: user.segundo_nombre,
        primer_apellido: user.primer_apellido,
        segundo_apellido: user.segundo_apellido,
        esta_activo: user.esta_activo,
        debe_cambiar_contrasena: user.debe_cambiar_contrasena,
        roles: (user as any).roles_usuario.map((ru: any) => ru.roles?.nombre).filter(Boolean),
      },
    };

    return sesion;
  }

  async renovarSesion(csrfToken: string, refreshToken?: string): Promise<TokenAcceso> {
    // Validar CSRF token
    if (!csrfToken) {
      throw new UnauthorizedException('Token CSRF inválido');
    }

    // Usar el refresh token proporcionado o intentar obtenerlo de la cookie
    const token = refreshToken || this.obtenerRefreshTokenDeCookie();

    if (!token) {
      throw new UnauthorizedException('No hay token de refresco activo');
    }

    // Verificar el refresh token
    let payload: any;
    try {
      const secreto = new TextEncoder().encode(
        process.env.JWT_SECRET || 'default-secret-must-change-in-prod',
      );
      payload = await jwtVerify(token, secreto);
    } catch {
      throw new UnauthorizedException('Token de refresco inválido');
    }

    const usuarioId = payload.sub;
    const familiaId = payload.familia_id;

    if (!usuarioId) {
      throw new UnauthorizedException('Token de refresco inválido');
    }

    // Revocar el refresh token anterior
    const tokenHash = this.hashToken(token);
    await this.prisma.tokens_renovacion.updateMany({
      where: {
        token_hash: tokenHash,
        familia_id: String(familiaId),
        consumido_en: null,
        revocado_en: null,
      },
      data: { consumido_en: new Date(), motivo_revocacion: 'Renovación' },
    });

    // Generar nuevo refresh token
    const newRefreshToken = await this.generarRefreshToken(Number(usuarioId), String(familiaId));

    // Generar nuevo access token
    const accessToken = await this.generarAcceso(Number(usuarioId), '');

    return {
      token_acceso: accessToken,
      tipo_token: 'Bearer' as const,
      expira_en: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
    };
  }

  async cerrarSesion(csrfToken: string, refreshToken?: string): Promise<void> {
    // Usar el refresh token proporcionado
    const token = refreshToken || this.obtenerRefreshTokenDeCookie();

    if (token) {
      const tokenHash = this.hashToken(token);
      // Obtener el family_id del token si está disponible, sino usar un valor por defecto
      let familiaId: string;
      try {
        const secreto = new TextEncoder().encode(
          process.env.JWT_SECRET || 'default-secret-must-change-in-prod',
        );
        const payload = (await jwtVerify(token, secreto)) as { familia_id?: string };
        familiaId = payload.familia_id || 'familia-id-desconocida';
      } catch {
        familiaId = 'familia-id-desconocida';
      }

      await this.prisma.tokens_renovacion.updateMany({
        where: {
          token_hash: tokenHash,
          familia_id: String(familiaId),
          consumido_en: null,
          revocado_en: null,
        },
        data: { consumido_en: new Date(), motivo_revocacion: 'Cierre de sesión' },
      });
    }

    // También limpiar el token del cliente (esto es del lado del servidor)
    // El cliente debe borrar las cookies csrf_token y renovacion
    return;
  }

  private obtenerRefreshTokenDeCookie(): string | null {
    // En un entorno real, leería de las cookies de la request
    // Por ahora retornamos null - esto requiere integración con Fastify cookies
    return null;
  }

  private async validarClave(password: string, hashAlmacenado: string): Promise<boolean> {
    try {
      return await verify(hashAlmacenado, password);
    } catch {
      return false;
    }
  }

  private async generarAcceso(usuarioId: number, email: string) {
    const secreto = new TextEncoder().encode(
      process.env.JWT_SECRET || 'default-secret-must-change-in-prod',
    );

    return await new SignJWT({
      sub: usuarioId.toString(),
      email,
      tipo: 'acceso',
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('15m')
      .sign(secreto);
  }

  private async generarRefreshToken(usuarioId: number, familiaId?: string) {
    const secreto = new TextEncoder().encode(
      process.env.JWT_SECRET || 'default-secret-must-change-in-prod',
    );

    const familia = familiaId || randomUUID();
    const token = await new SignJWT({
      sub: usuarioId.toString(),
      familia_id: familia,
      tipo: 'refresh',
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('30d')
      .sign(secreto);

    const hashToken = this.hashToken(token);

    await this.prisma.tokens_renovacion.create({
      data: {
        usuario_id: usuarioId,
        familia_id: familia,
        token_hash: hashToken,
        expira_en: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    return token;
  }

  private hashToken(token: string): Uint8Array<ArrayBuffer> {
    const buf = createHash('sha256').update(token).digest();
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  }
}
