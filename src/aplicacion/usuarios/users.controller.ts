import { Controller, Get, Put, Body, HttpCode, HttpStatus, Request, Param } from '@nestjs/common';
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

  // S5 Tareas 7.6 y 7.7: Gestión de roles
  @Put('roles')
  @HttpCode(HttpStatus.OK)
  async asignarRoles(@Request() req: any, @Body() rolIds: number[]) {
    return this.usersService.asignarRoles(req.user.id, rolIds);
  }

  @Post('roles/:rol_id')
  @HttpCode(HttpStatus.OK)
  async agregarRol(@Request() req: any, @Param('rol_id') rolId: number) {
    return this.usersService.agregarRol(req.user.id, rolId);
  }

  @Delete('roles/:rol_id')
  @HttpCode(HttpStatus.OK)
  async quitarRol(@Request() req: any, @Param('rol_id') rolId: number) {
    return this.usersService.quitarRol(req.user.id, rolId);
  }
}