import { Controller, Get, Post, Put, Delete, Body, HttpCode, HttpStatus, Request, Param, ForbiddenException, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { UserCreateDto, UserUpdateDto } from './dto.js';
import { AuthGuard } from '../auth/auth.guard.js';
import { RoleGuard } from '../auth/role.guard.js';
import { Roles } from '../auth/roles.decorator.js';

@Controller('usuarios')
@UseGuards(AuthGuard, RoleGuard)
@Roles('ADMIN')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  async listarUsuarios(
    @Body('pagina') pagina?: number,
    @Body('por_pagina') porPagina?: number,
    @Body('buscar') buscar?: string,
  ) {
    const paginaNum = pagina ? Number(pagina) : 1;
    const porPaginaNum = porPagina ? Number(porPagina) : 20;
    return this.usersService.listarUsuarios(paginaNum, porPaginaNum, buscar);
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async obtenerUsuario(@Param('id') id: number) {
    return this.usersService.obtenerUsuario(Number(id));
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async crearUsuario(@Body() createDto: UserCreateDto) {
    return this.usersService.crearUsuario(createDto);
  }

  @Put(':id')
  @HttpCode(HttpStatus.OK)
  async actualizarUsuario(@Param('id') id: number, @Body() updateDto: UserUpdateDto) {
    return this.usersService.actualizarUsuario(Number(id), updateDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async eliminarUsuario(@Param('id') id: number, @Request() req: any) {
    if (Number(id) === req.user?.id) {
      throw new ForbiddenException('No se puede eliminar su propio usuario');
    }
    return this.usersService.eliminarUsuario(Number(id));
  }

  @Put('roles')
  @HttpCode(HttpStatus.OK)
  async asignarRoles(@Request() req: any, @Body() rolIds: number[]) {
    return this.usersService.asignarRoles(req.user.id, rolIds);
  }

  @Post('roles/:rol_id')
  @HttpCode(HttpStatus.OK)
  async agregarRol(@Request() req: any, @Param('rol_id') rolId: number) {
    return this.usersService.agregarRol(req.user.id, Number(rolId));
  }

  @Delete('roles/:rol_id')
  @HttpCode(HttpStatus.OK)
  async quitarRol(@Request() req: any, @Param('rol_id') rolId: number) {
    return this.usersService.quitarRol(req.user.id, Number(rolId));
  }
}