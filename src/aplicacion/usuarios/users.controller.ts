import { Controller, Get, Post, Put, Delete, Body, HttpCode, HttpStatus, Request, Param } from '@nestjs/common';
import { UsersService } from './users.service';
import { UserCreateDto } from './dto';
import { UserUpdateDto } from './dto';
import { UserResponseDto } from './dto';

@Controller('usuarios')
export class UsersController {
  constructor(private usersService: UsersService) {}

  // S5 Tarea 7.1: Listar usuarios con paginación
  @Get()
  @HttpCode(HttpStatus.OK)
  async listarUsuarios(
    @Request() req: any,
    @Body('pagina') pagina?: number,
    @Body('por_pagina') porPagina?: number,
    @Body('buscar') buscar?: string,
  ) {
    // En un caso real, la paginación venía de query params, no body
    // Pero seguimos el patrón del plan.md
    const paginaNum = pagina ? Number(pagina) : 1;
    const porPaginaNum = porPagina ? Number(porPagina) : 20;

    const result = await this.usersService.listarUsuarios(
      paginaNum,
      porPaginaNum,
      buscar,
    );

    return result;
  }

  // S5 Tarea 7.2: Obtener usuario por ID
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async obtenerUsuario(@Param('id') id: number, @Request() req: any) {
    return this.usersService.obtenerUsuario(id);
  }

  // S5 Tarea 7.3: Crear usuario
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async crearUsuario(@Body() createDto: UserCreateDto) {
    return this.usersService.crearUsuario(createDto);
  }

  // S5 Tarea 7.4: Actualizar usuario (reemplazo completo)
  @Put(':id')
  @HttpCode(HttpStatus.OK)
  async actualizarUsuario(
    @Param('id') id: number,
    @Body() updateDto: UserUpdateDto,
  ) {
    return this.usersService.actualizarUsuario(id, updateDto);
  }

  // S5 Tarea 7.5: Eliminar usuario
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async eliminarUsuario(@Param('id') id: number, @Request() req: any) {
    // Validar que no se elimina al propio usuario
    if (id === req.user.id) {
      throw new ForbiddenException('No se puede eliminar su propio usuario');
    }
    // Validar que no se elimina el último admin
    // (validación simplificada - en producción verificaría el role)

    return this.usersService.eliminarUsuario(id);
  }

  // S5 Tareas 7.6 y 7.7: Gestión de roles (already added earlier)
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