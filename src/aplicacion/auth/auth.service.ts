import { Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, randomUUID } from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import { hash, verify } from '@node-rs/argon2';
import { PrismaService } from '../../infraestructura/persistencia/prisma/prisma.service.js';
import { LoginDto, RefreshDto, LogoutDto } from './dto.js';

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService) {}

  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;

    const user = await this.prisma.usuarios.findUnique({
      where: { email },
      include: { roles_usuario: { include: { roles: true } } },
    });

    if (!user) {
      throw new UnauthorizedException('Credenciales invA?lidas');
    }

    const passwordValida = await this.validarClave(password, user.clave);
    if (!passwordValida) {
      throw new UnauthorizedException('Credenciales invA?lidas');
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

  async refresh(refreshDto: RefreshDto) {
    const { token } = refreshDto;

    try {
      let payload: any;
      try {
        const verified = await jwtVerify(
          token,
          new TextEncoder().encode(process.env.JWT_SECRET || 'default-secret-must-change-in-prod'),
        );
        payload = verified.payload;
      } catch {
        throw new UnauthorizedException('Token de refresco invA?lido');
      }

      const usuarioId = (payload as any).sub;
      const familiaId = (payload as any).familia_id;
      if (!usuarioId) {
        throw new UnauthorizedException('Token de refresco invA?lido');
      }

      const tokenHash = this.hashToken(token);
      const tokenDb = await this.prisma.tokens_renovacion.findFirst({
        where: {
          token_hash: tokenHash,
          familia_id: String(familiaId),
          consumido_en: null,
          revocado_en: null,
        },
      });

      if (!tokenDb) {
        throw new UnauthorizedException('Token de refresco invA?lido o expirado');
      }

      if (new Date(tokenDb.expira_en) < new Date()) {
        await this.prisma.tokens_renovacion.update({
          where: { id: tokenDb.id },
          data: { consumido_en: new Date() },
        });
        throw new UnauthorizedException('Token de refresco expirado');
      }

      const user = await this.prisma.usuarios.findUnique({
        where: { id: Number(usuarioId) },
        include: { roles_usuario: { include: { roles: true } } },
      });

      if (!user || !user.esta_activo) {
        throw new UnauthorizedException('Usuario no disponible');
      }

      await this.prisma.tokens_renovacion.update({
        where: { id: tokenDb.id },
        data: { consumido_en: new Date(), motivo_revocacion: 'Rotado' },
      });

      const newRefreshToken = await this.generarRefreshToken(user.id, String(familiaId));
      const accessToken = await this.generarAcceso(user.id, user.email);

      return {
        accessToken,
        refreshToken: newRefreshToken,
        user: {
          id: user.id,
          email: user.email,
          role: (user as any).roles_usuario?.[0]?.roles?.nombre,
        },
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException('Error al renovar token');
    }
  }

  async logout(logoutDto: LogoutDto) {
    const { token } = logoutDto;

    try {
      let payload: any;
      try {
        const verified = await jwtVerify(
          token,
          new TextEncoder().encode(process.env.JWT_SECRET || 'default-secret-must-change-in-prod'),
        );
        payload = verified.payload;
      } catch {
        throw new UnauthorizedException('Token invA?lido para cierre de sesiA3n');
      }

      const familiaId = (payload as any).familia_id;
      if (familiaId) {
        await this.prisma.tokens_renovacion.updateMany({
          where: {
            familia_id: String(familiaId),
            consumido_en: null,
            revocado_en: null,
          },
          data: {
            revocado_en: new Date(),
            motivo_revocacion: 'Cierre de sesiA3n',
          },
        });
      } else {
        const tokenHash = this.hashToken(token);
        await this.prisma.tokens_renovacion.updateMany({
          where: { token_hash: tokenHash },
          data: {
            revocado_en: new Date(),
            motivo_revocacion: 'Cierre de sesiA3n',
          },
        });
      }

      return { mensaje: 'SesiA3n cerrada exitosamente' };
    } catch (error) {
      if (error instanceof UnauthorizedException) throw error;
      throw new UnauthorizedException('Token invA?lido para cierre de sesiA3n');
    }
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