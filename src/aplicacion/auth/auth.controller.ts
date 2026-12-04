import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import { LogoutDto } from './dto/logout.dto';

@Controller('autenticacion')
export class AuthController {
  constructor(private authService: AuthService) {}

  // S7 Tarea 9.1: Login - 10 peticiones por minuto por IP
  @Post('login')
  @Throttle(10, 60)
  @HttpCode(HttpStatus.OK)
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  // S7 Tarea 9.1: Refresh - 10 peticiones por minuto por IP (mismo límite general)
  @Post('refresh')
  @Throttle(10, 60)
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