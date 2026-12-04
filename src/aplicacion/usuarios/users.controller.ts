import { Controller, Get, Put, Body, HttpCode, HttpStatus, Request } from '@nestjs/common';
import { UsersService } from './users.service';
import { UserProfileDto } from './dto';
import { ChangePasswordDto } from './dto';

@Controller('usuarios')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('profile')
  async perfil(@Request() req: any) {
    return this.usersService.obtenerPerfil(req.user.id);
  }

  @Put('password')
  @HttpCode(HttpStatus.OK)
  async cambiarPassword(
    @Request() req: any,
    @Body() changePasswordDto: ChangePasswordDto,
  ) {
    return this.usersService.cambiarPassword(
      req.user.id,
      changePasswordDto.oldPassword,
      changePasswordDto.newPassword,
    );
  }
}