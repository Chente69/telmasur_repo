import { Controller, Get, Post, Put, Delete, Body, HttpCode, HttpStatus, Param, Request, UseGuards } from '@nestjs/common';
import { RolesService } from './roles.service.js';
import { AuthGuard } from '../auth/auth.guard.js';
import { RoleGuard } from '../auth/role.guard.js';
import { Roles } from '../auth/roles.decorator.js';

@Controller('roles')
@UseGuards(AuthGuard, RoleGuard)
@Roles('ADMIN')
export class RolesController {
  constructor(private rolesService: RolesService) {}

  // S6 Tarea 8.1: Listar roles - catA?logo corto, sin paginar, orden ascendente
  @Get()
  @HttpCode(HttpStatus.OK)
  async listarRoles(@Request() req: any) {
    return this.rolesService.listarRoles();
  }

  // S6 Tarea 8.2: Crear rol - nombre normalizado a mayA?sculas, A?nico functional upper(nombre)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async crearRol(@Body() nombre: string) {
    return this.rolesService.crearRol(nombre);
  }

  // S6 Tarea 8.3: Consultar un rol por ID
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async consultarRol(@Param('id') id: number, @Request() req: any) {
    return this.rolesService.consultarRol(id);
  }

  // S6 Tarea 8.4: Editar rol - reemplaza nombre y descripciA3n (ambos obligatorios)
  // 409 si intentamos cambiar el nombre de ADMIN
  @Put(':id')
  @HttpCode(HttpStatus.OK)
  async editarRol(
    @Param('id') id: number,
    @Body() body: { nombre: string; descripcion: string },
    @Request() req: any,
  ) {
    return this.rolesService.editarRol(id, body.nombre, body.descripcion);
  }

  // S6 Tarea 8.5: Eliminar rol - solo si no tiene usuarios asignados (RESTRICT en FK)
  @Delete(':id')
  @HttpCode(HttpStatus.OK)
  async eliminarRol(@Param('id') id: number, @Request() req: any) {
    return this.rolesService.eliminarRol(id);
  }
}