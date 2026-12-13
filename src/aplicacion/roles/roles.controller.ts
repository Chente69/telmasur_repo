import { Controller, Get, Post, Put, Delete, Body, HttpCode, HttpStatus, Param, UseGuards } from '@nestjs/common';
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
  async listarRoles() {
    return this.rolesService.listarRoles();
  }

  // S6 Tarea 8.2: Crear rol - nombre normalizado a mayA?sculas, A?nico functional upper(nombre)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async crearRol(@Body() body: { nombre: string; descripcion?: string | null }) {
    return this.rolesService.crearRol(body.nombre, body.descripcion ?? undefined);
  }

  // S6 Tarea 8.3: Consultar un rol por ID
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async consultarRol(@Param('id') id: string) {
    return this.rolesService.consultarRol(Number(id));
  }

  // S6 Tarea 8.4: Editar rol - reemplaza nombre y descripciA3n (ambos obligatorios)
  // 409 si intentamos cambiar el nombre de ADMIN
  @Put(':id')
  @HttpCode(HttpStatus.OK)
  async editarRol(
    @Param('id') id: string,
    @Body() body: { nombre: string; descripcion: string },
  ) {
    return this.rolesService.editarRol(Number(id), body.nombre, body.descripcion);
  }

  // S6 Tarea 8.5: Eliminar rol - solo si no tiene usuarios asignados (RESTRICT en FK)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async eliminarRol(@Param('id') id: string) {
    await this.rolesService.eliminarRol(Number(id));
  }
}