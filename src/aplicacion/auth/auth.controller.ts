import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Request,
  Res,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from './auth.service.js';
import {
  CambioContrasena,
  Credenciales,
  Restablecimiento,
  SesionIniciada,
  SolicitudRestablecimiento,
  TokenAcceso,
  UsuarioDto,
} from './dto.js';
import { SesionGuard } from './auth.guard.js';
import type { PeticionSesion, RespuestaCookies } from './tipos-sesion.js';
import { cookieSettings } from './opciones-cookie.js';

const REFRESH_COOKIE = 'renovacion';
const REFRESH_PATH = '/api/v1/autenticacion';
const REFRESH_MAX_AGE = 30 * 24 * 60 * 60;

@Controller('autenticacion')
export class AuthController {
  constructor(private authService: AuthService) {}

  // POST /api/v1/autenticacion/iniciar-sesion
  @Post('iniciar-sesion')
  @HttpCode(HttpStatus.OK)
  async iniciarSesion(
    @Body() credenciales: Credenciales,
    @Res({ passthrough: true }) res: RespuestaCookies,
  ): Promise<SesionIniciada> {
    const { sesion, refreshToken } = await this.authService.iniciarSesion(credenciales);
    res.cookie('csrf_token', sesion.csrf_token, {
      ...cookieSettings,
      httpOnly: false,
      path: '/',
    });
    res.cookie(REFRESH_COOKIE, refreshToken, {
      ...cookieSettings,
      httpOnly: true,
      path: REFRESH_PATH,
      maxAge: REFRESH_MAX_AGE * 1000,
    });
    return sesion;
  }

  // POST /api/v1/autenticacion/renovar
  @Post('renovar')
  @HttpCode(HttpStatus.OK)
  async renovarSesion(
    @Headers('x-csrf-token') csrfToken: string,
    @Request() req: PeticionSesion,
    @Res({ passthrough: true }) res: RespuestaCookies,
  ): Promise<TokenAcceso> {
    const { token, refreshToken } = await this.authService.renovarSesion(
      csrfToken,
      req.cookies?.[REFRESH_COOKIE],
    );
    res.cookie(REFRESH_COOKIE, refreshToken, {
      ...cookieSettings,
      httpOnly: true,
      path: REFRESH_PATH,
      maxAge: REFRESH_MAX_AGE * 1000,
    });
    return token;
  }

  // POST /api/v1/autenticacion/cerrar-sesion
  @Post('cerrar-sesion')
  @HttpCode(HttpStatus.OK)
  async cerrarSesion(
    @Headers('x-csrf-token') csrfToken: string,
    @Request() req: PeticionSesion,
    @Res({ passthrough: true }) res: RespuestaCookies,
  ): Promise<void> {
    await this.authService.cerrarSesion(csrfToken, req.cookies?.[REFRESH_COOKIE]);
    res.clearCookie(REFRESH_COOKIE, { path: REFRESH_PATH });
    res.clearCookie('csrf_token', { path: '/' });
  }

  // GET /api/v1/autenticacion/perfil
  @Get('perfil')
  @UseGuards(SesionGuard)
  async consultarPerfil(@Request() req: PeticionSesion): Promise<UsuarioDto> {
    return this.authService.consultarPerfil(req.user.id);
  }

  // POST /api/v1/autenticacion/cambiar-contrasena
  @Post('cambiar-contrasena')
  @HttpCode(HttpStatus.OK)
  @UseGuards(SesionGuard)
  async cambiarContrasena(
    @Body() body: CambioContrasena,
    @Request() req: PeticionSesion,
  ): Promise<TokenAcceso> {
    return this.authService.cambiarContrasena(
      req.user.id,
      body.contrasena_actual,
      body.contrasena_nueva,
      req.cookies?.[REFRESH_COOKIE],
    );
  }

  // POST /api/v1/autenticacion/solicitar-restablecimiento
  @Post('solicitar-restablecimiento')
  @HttpCode(HttpStatus.ACCEPTED)
  async solicitarRestablecimiento(
    @Body() body: SolicitudRestablecimiento,
  ): Promise<void> {
    await this.authService.solicitarRestablecimiento(body.correo);
  }

  // POST /api/v1/autenticacion/restablecer-contrasena
  @Post('restablecer-contrasena')
  @HttpCode(HttpStatus.NO_CONTENT)
  async restablecerContrasena(@Body() body: Restablecimiento): Promise<void> {
    await this.authService.restablecerContrasena(body.token, body.contrasena_nueva);
  }
}
