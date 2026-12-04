import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../infraestructura/persistencia/prisma/prisma.service';
import { jwtVerify, jwtSign } from 'jose';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import { LogoutDto } from './dto/logout.dto';

@Injectable()
export class AuthService {
  constructor(private prisma: PrismaService) {}

  async login(loginDto: LoginDto) {
    const { email, password } = loginDto;

    // Buscar usuario por email (esquema admin_schema)
    const user = await this.prisma.usuarios.findUnique({
      where: { email },
      include: { roles_usuario: true },
    });

    if (!user) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    // Verificar contraseña (en producción usar Argon2id.compare)
    const passwordValida = await this.validarClave(password, user.clave);

    if (!passwordValida) {
      throw new UnauthorizedException('Credenciales inválidas');
    }

    // Verificar que el usuario esté activo
    if (!user.esta_activo) {
      throw new UnauthorizedException('Cuenta desactivada');
    }

    // Generar JWT access token (expiración: 15 minutos)
    const accessToken = await this.generarAcceso(user.id, user.email, user.roles_usuario);

    // Generar refresh token con rotación de familia
    const refreshToken = await this.generarRefreshToken(user.id);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.roles_usuario[0]?.role?.nombre,
      },
    };
  }

  async refresh(refreshDto: RefreshDto) {
    const { token } = refreshDto;

    try {
      // Verificar refresh token
      let payload: any;
      try {
        const verified = await jwtVerify(
          token,
          new TextEncoder().encode(process.env.JWT_SECRET || 'default-secret-must-change-in-prod'),
        );
        payload = verified.payload;
      } catch {
        throw new UnauthorizedException('Token de refresco inválido');
      }

      const usuarioId = (payload as any).sub;
      const familiaId = (payload as any).familia_id;

      if (!usuarioId) {
        throw new UnauthorizedException('Token de refresco inválido');
      }

      // Buscar el token en la base de datos para validar que existe y no ha sido consumido/revocado
      const tokenHash = this.hashToken(token);
      const tokenDb = await this.prisma.tokens_renovacion.findFirst({
        where: {
          token_hash: tokenHash,
          familia_id: familiaId,
          consumido_en: null,
          revocado_en: null,
        },
      });

      if (!tokenDb) {
        throw new UnauthorizedException('Token de refresco inválido o expirado');
      }

      // Verificar que el token no haya expirado
      if (new Date(tokenDb.expira_en) < new Date()) {
        // Marcar como consumido/expirado
        await this.prisma.tokens_renovacion.update({
          where: { id: tokenDb.id },
          data: { consumido_en: new Date() },
        });
        throw new UnauthorizedException('Token de refresco expirado');
      }

      // Usuario del token
      const user = await this.prisma.usuarios.findUnique({
        where: { id: Number(usuarioId) },
        include: { roles_usuario: true },
      });

      if (!user || !user.esta_activo) {
        throw new UnauthorizedException('Usuario no disponible');
      }

      // Rotar token: consumir el actual y crear uno nuevo
      await this.prisma.tokens_renovacion.update({
        where: { id: tokenDb.id },
        data: { consumido_en: new Date(), motivo_revocacion: 'Rotado' },
      });

      // Crear nuevo refresh token en la misma familia
      const newRefreshToken = await this.generarRefreshToken(user.id, familiaId);

      // Generar nuevo JWT access token
      const accessToken = await this.generarAcceso(user.id, user.email, user.roles_usuario);

      return {
        accessToken,
        refreshToken: newRefreshToken,
        user: {
          id: user.id,
          email: user.email,
          role: user.roles_usuario[0]?.role?.nombre,
        },
      };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Error al renovar token');
    }
  }

  async logout(logoutDto: LogoutDto) {
    const { token } = logoutDto;

    try {
      // Verificar y decodificar el token para obtener la familia_id
      let payload: any;
      try {
        const verified = await jwtVerify(
          token,
          new TextEncoder().encode(process.env.JWT_SECRET || 'default-secret-must-change-in-prod'),
        );
        payload = verified.payload;
      } catch {
        throw new UnauthorizedException('Token inválido para cierre de sesión');
      }

      const familiaId = (payload as any).familia_id;

      if (familiaId) {
        // Revocar todos los tokens de la familia
        await this.prisma.tokens_renovacion.updateMany({
          where: {
            familia_id: String(familiaId),
            consumido_en: null,
            revocado_en: null,
          },
          data: {
            revocado_en: new Date(),
            motivo_revocacion: 'Cierre de sesión',
          },
        });
      } else {
        // Revocar solo este token específico
        const tokenHash = this.hashToken(token);
        await this.prisma.tokens_renovacion.update({
          where: { token_hash: tokenHash },
          data: {
            revocado_en: new Date(),
            motivo_revocacion: 'Cierre de sesión',
          },
        });
      }

      return { mensaje: 'Sesión cerrada exitosamente' };
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Token inválido para cierre de sesión');
    }
  }

  private async validarClave(password: string, hashAlmacenado: string): Promise<boolean> {
    // En producción: usar Argon2id.compare
    // Por ahora comparación simple - en un proyecto real usar bcrypt o argon2
    // Esto es un placeholder para la implementación S3
    return password === hashAlmacenado;
  }

  private async generarAcceso(
    usuarioId: number,
    email: string,
    roles: any[],
  ) {
    const secreto = new TextEncoder().encode(
      process.env.JWT_SECRET || 'default-secret-must-change-in-prod',
    );

    const payload = {
      sub: usuarioId.toString(),
      email,
      tipo: 'acceso',
    };

    const token = await jwtSign(payload, secreto, {
      expiresIn: '15m',
    });

    return token;
  }

  private async generarRefreshToken(
    usuarioId: number,
    familiaId?: string,
  ) {
    const secreto = new TextEncoder().encode(
      process.env.JWT_SECRET || 'default-secret-must-change-in-prod',
    );

    const familia = familiaId || crypto.randomUUID();

    const payload = {
      sub: usuarioId.toString(),
      familia_id: familia,
      tipo: 'refresh',
    };

    const token = await jwtSign(payload, secreto, {
      expiresIn: '30d',
    });

    // Almacenar refresh token en la base de datos con hash
    const tokenBytes = new TextEncoder().encode(token);
    const hash = this.hashData(tokenBytes);

    await this.prisma.tokens_renovacion.create({
      data: {
        familia_id: familia,
        token_hash: hash,
        expira_en: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 días
      },
    });

    return token;
  }

  private hashData(data: Buffer): Buffer {
    const { createHash } = await import('crypto');
    return createHash('sha256').update(data).digest();
  }

  private hashToken(token: string): Buffer {
    const { createHash } = await import('crypto');
    return createHash('sha256').update(token).digest();
  }
}