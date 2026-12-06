import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto.js';
import { RefreshDto } from './dto.js';
import { LogoutDto } from './dto.js';

@Controller('autenticacion')
export class AuthController {
  constructor(private authService: AuthService) {}

  // S7 Tarea 9.1: Login - 10 peticiones por minuto por IP
  @Post('login')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  // S7 Tarea 9.1: Refresh - 10 peticiones por minuto por IP (mismo límite general)
  @Post('refresh')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  async refresh(@Body() refreshDto: RefreshDto) {
    return this.authService.refresh(refreshDto);
  }

  // S7 Tarea 9.1: Logout - Sin límite estricto (idempotente, seguro)
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(@Body() logoutDto: LogoutDto) {
    return this.authService.logout(logoutDto);
  }
}