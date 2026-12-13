import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { SignJWT, jwtVerify, type JWTPayload } from 'jose';
import { hash, verify } from '@node-rs/argon2';
import { PrismaService } from '../../infraestructura/persistencia/prisma/prisma.service.js';
import { UsersService } from '../usuarios/users.service.js';
import {
  Credenciales,
  SesionIniciada,
  TokenAcceso,
  UsuarioDto,
} from './dto.js';

const SECRETO_POR_DEFECTO = 'default-secret-must-change-in-prod';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private usersService: UsersService,
  ) {}

  private get secreto() {
    return new TextEncoder().encode(process.env.JWT_SECRET || SECRETO_POR_DEFECTO);
  }

  async iniciarSesion(
    credenciales: Credenciales,
  ): Promise<{ sesion: SesionIniciada; refreshToken: string }> {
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
    const csrf = randomUUID();

    const sesion: SesionIniciada = {
      token_acceso: accessToken,
      tipo_token: 'Bearer',
      expira_en: this.expiracionAcceso(),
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
        roles: user.roles_usuario
          .filter((ru) => ru.roles)
          .map((ru) => ({ id: ru.roles.id, nombre: ru.roles.nombre })),
        creado_en: user.creado_en.toISOString(),
        actualizado_en: user.actualizado_en.toISOString(),
      },
    };

    return { sesion, refreshToken };
  }

  async renovarSesion(
    csrfToken: string,
    refreshToken?: string,
  ): Promise<{ token: TokenAcceso; refreshToken: string }> {
    if (!csrfToken) {
      throw new UnauthorizedException('Token CSRF inválido');
    }

    const token = refreshToken || this.obtenerRefreshTokenDeCookie();

    if (!token) {
      throw new UnauthorizedException('No hay token de refresco activo');
    }

    let payload: JWTPayload;
    try {
      ({ payload } = await jwtVerify(token, this.secreto));
    } catch {
      throw new UnauthorizedException('Token de refresco inválido');
    }

    if (payload.tipo !== 'refresh') {
      throw new UnauthorizedException('Token de refresco inválido');
    }

    const usuarioId = Number(payload.sub);
    const familiaId = payload.familia_id;

    if (!usuarioId || !familiaId) {
      throw new UnauthorizedException('Token de refresco inválido');
    }

    const registro = await this.prisma.tokens_renovacion.findUnique({
      where: { token_hash: this.hashToken(token) },
    });

    if (
      !registro ||
      registro.usuario_id !== usuarioId ||
      registro.familia_id !== String(familiaId) ||
      registro.consumido_en ||
      registro.revocado_en ||
      registro.expira_en.getTime() < Date.now()
    ) {
      throw new UnauthorizedException('Token de refresco inválido');
    }

    const usuario = await this.prisma.usuarios.findUnique({
      where: { id: usuarioId },
    });

    if (!usuario || !usuario.esta_activo) {
      throw new UnauthorizedException('Token de refresco inválido');
    }

    // Rotación: el token presentado queda consumido (no revocado).
    await this.prisma.tokens_renovacion.updateMany({
      where: {
        token_hash: this.hashToken(token),
        consumido_en: null,
        revocado_en: null,
      },
      data: { consumido_en: new Date() },
    });

    const newRefreshToken = await this.generarRefreshToken(usuarioId, String(familiaId));
    const accessToken = await this.generarAcceso(usuarioId, usuario.email);

    return {
      token: {
        token_acceso: accessToken,
        tipo_token: 'Bearer',
        expira_en: this.expiracionAcceso(),
      },
      refreshToken: newRefreshToken,
    };
  }

  async cerrarSesion(csrfToken: string, refreshToken?: string): Promise<void> {
    if (!csrfToken) {
      throw new UnauthorizedException('Token CSRF inválido');
    }

    const token = refreshToken || this.obtenerRefreshTokenDeCookie();

    if (token) {
      let familiaId: string | null;
      try {
        const { payload } = await jwtVerify(token, this.secreto);
        const claim = (payload as { familia_id?: unknown }).familia_id;
        familiaId = typeof claim === 'string' ? claim : null;
      } catch {
        familiaId = null;
      }

      if (familiaId) {
        await this.prisma.tokens_renovacion.updateMany({
          where: {
            token_hash: this.hashToken(token),
            familia_id: familiaId,
            revocado_en: null,
          },
          data: { revocado_en: new Date(), motivo_revocacion: 'CIERRE_SESION' },
        });
      }
    }
  }

  async consultarPerfil(usuarioId: number): Promise<UsuarioDto> {
    return this.usersService.obtenerPerfil(usuarioId);
  }

  async cambiarContrasena(
    usuarioId: number,
    contrasenaActual: string,
    contrasenaNueva: string,
    refreshToken?: string,
  ): Promise<TokenAcceso> {
    let familiaId: string | null = null;
    if (refreshToken) {
      try {
        const { payload } = await jwtVerify(refreshToken, this.secreto);
        const claim = (payload as { familia_id?: unknown }).familia_id;
        familiaId = typeof claim === 'string' ? claim : null;
      } catch {
        familiaId = null;
      }
    }

    const usuario = await this.usersService.cambiarContrasena(
      usuarioId,
      contrasenaActual,
      contrasenaNueva,
      familiaId,
    );

    const accessToken = await this.generarAcceso(usuarioId, usuario.correo);

    return {
      token_acceso: accessToken,
      tipo_token: 'Bearer',
      expira_en: this.expiracionAcceso(),
    };
  }

  /**
   * Solicita un restablecimiento. Responde siempre sin revelar si la cuenta
   * existe. En este entorno no hay servidor de correo: el enlace se registra
   * en el log para poder probar el flujo.
   */
  async solicitarRestablecimiento(correo: string): Promise<void> {
    const user = await this.prisma.usuarios.findFirst({
      where: { email: correo?.trim().toLowerCase(), esta_activo: true },
    });

    if (!user) return;

    const token = randomBytes(32).toString('hex');
    const tokenHash = this.hashToken(token);
    const expira = new Date(Date.now() + 45 * 60 * 1000);

    await this.prisma.$transaction([
      this.prisma.tokens_restablecimiento.updateMany({
        where: { usuario_id: user.id, usado_en: null, invalidado_en: null },
        data: { invalidado_en: new Date() },
      }),
      this.prisma.tokens_restablecimiento.create({
        data: {
          usuario_id: user.id,
          token_hash: tokenHash,
          expira_en: expira,
        },
      }),
    ]);

    console.log(
      `[restablecimiento] enlace para ${user.email}: /restablecer-contrasena?token=${token}`,
    );
  }

  async restablecerContrasena(token: string, contrasenaNueva: string): Promise<void> {
    const tokenHash = this.hashToken(token);

    const registro = await this.prisma.tokens_restablecimiento.findUnique({
      where: { token_hash: tokenHash },
    });

    if (
      !registro ||
      registro.usado_en ||
      registro.invalidado_en ||
      registro.expira_en.getTime() < Date.now()
    ) {
      throw new BadRequestException('Token de restablecimiento inválido');
    }

    const claveHash = await hash(contrasenaNueva);

    await this.prisma.$transaction([
      this.prisma.tokens_restablecimiento.update({
        where: { id: registro.id },
        data: { usado_en: new Date() },
      }),
      this.prisma.tokens_restablecimiento.updateMany({
        where: {
          usuario_id: registro.usuario_id,
          id: { not: registro.id },
          usado_en: null,
          invalidado_en: null,
        },
        data: { invalidado_en: new Date() },
      }),
      this.prisma.tokens_renovacion.updateMany({
        where: { usuario_id: registro.usuario_id, revocado_en: null },
        data: { revocado_en: new Date(), motivo_revocacion: 'RESTABLECIMIENTO' },
      }),
      this.prisma.usuarios.update({
        where: { id: registro.usuario_id },
        data: {
          clave: claveHash,
          debe_cambiar_contrasena: false,
          actualizado_en: new Date(),
        },
      }),
    ]);
  }

  private expiracionAcceso() {
    return new Date(Date.now() + 15 * 60 * 1000).toISOString();
  }

  private obtenerRefreshTokenDeCookie(): string | null {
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
    return await new SignJWT({
      sub: usuarioId.toString(),
      email,
      tipo: 'acceso',
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('15m')
      .sign(this.secreto);
  }

  private async generarRefreshToken(usuarioId: number, familiaId?: string) {
    const familia = familiaId || randomUUID();
    const token = await new SignJWT({
      sub: usuarioId.toString(),
      familia_id: familia,
      tipo: 'refresh',
      jti: randomUUID(),     // identificación única por token (evita colisión si login+refresh < 1s)
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setIssuedAt()
      .setExpirationTime('30d')
      .sign(this.secreto);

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
