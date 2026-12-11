import { Controller, Post, Body, HttpCode, HttpStatus, Request, Res } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { Credenciales, SesionIniciada, TokenAcceso } from './dto.js';

@Controller('autenticacion')
export class AuthController {
  constructor(private authService: AuthService) {}

  // POST /api/v1/autenticacion/iniciar-sesion
  @Post('iniciar-sesion')
  @HttpCode(HttpStatus.OK)
  async iniciarSesion(@Body() credenciales: Credenciales, @Res() res: any): Promise<SesionIniciada> {
    const sesion = await this.authService.iniciarSesion(credenciales);
    res.cookie('csrf_token', sesion.csrf_token, { httpOnly: true, sameSite: 'lax' });
    return sesion;
  }

  // POST /api/v1/autenticacion/renovar
  @Post('renovar')
  @HttpCode(HttpStatus.OK)
  async renovarSesion(@Body() csrfToken: string, @Request() req: any): Promise<TokenAcceso> {
    const refreshToken = req.cookies?.renovacion;
    return this.authService.renovarSesion(csrfToken, refreshToken);
  }

  // POST /api/v1/autenticacion/cerrar-sesion
  @Post('cerrar-sesion')
  @HttpCode(HttpStatus.OK)
  async cerrarSesion(@Body() csrfToken: string, @Request() req: any): Promise<void> {
    const refreshToken = req.cookies?.renovacion;
    return this.authService.cerrarSesion(csrfToken, refreshToken);
  }
}
