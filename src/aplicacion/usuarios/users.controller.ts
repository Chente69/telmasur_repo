import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service.js';
import type {
  AltaUsuario,
  AsignacionRoles,
  ContrasenaTemporal,
  EdicionUsuario,
} from './dto.js';
import { AuthGuard } from '../auth/auth.guard.js';
import { RoleGuard } from '../auth/role.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import type { PeticionSesion } from '../auth/tipos-sesion.js';

@Controller('usuarios')
@UseGuards(AuthGuard, RoleGuard)
@Roles('ADMIN')
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get()
  async listarUsuarios(
    @Query('pagina') pagina?: string,
    @Query('por_pagina') porPagina?: string,
    @Query('texto') texto?: string,
    @Query('estado') estado?: string,
    @Query('rol') rol?: string,
  ) {
    const filtros: {
      pagina?: number;
      porPagina?: number;
      texto?: string;
      estado?: string;
      rol?: string;
    } = {};

    if (pagina) filtros.pagina = Number(pagina);
    if (porPagina) filtros.porPagina = Number(porPagina);
    if (texto) filtros.texto = texto;
    if (estado) filtros.estado = estado;
    if (rol) filtros.rol = rol;

    return this.usersService.listarUsuarios(filtros);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async crearUsuario(@Body() createDto: AltaUsuario) {
    return this.usersService.crearUsuario(createDto);
  }

  @Get(':id')
  async obtenerUsuario(@Param('id') id: string) {
    return this.usersService.obtenerUsuario(Number(id));
  }

  @Put(':id')
  async actualizarUsuario(
    @Param('id') id: string,
    @Body() updateDto: EdicionUsuario,
  ) {
    return this.usersService.actualizarUsuario(Number(id), updateDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async eliminarUsuario(@Param('id') id: string, @Request() req: PeticionSesion) {
    await this.usersService.eliminarUsuario(Number(id), req.user.id);
  }

  @Put(':id/roles')
  async reemplazarRoles(
    @Param('id') id: string,
    @Body() body: AsignacionRoles,
  ) {
    return this.usersService.reemplazarRoles(Number(id), body.roles ?? []);
  }

  @Post(':id/roles/:rol_id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async agregarRol(
    @Param('id') id: string,
    @Param('rol_id') rolId: string,
  ) {
    await this.usersService.agregarRol(Number(id), Number(rolId));
  }

  @Delete(':id/roles/:rol_id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async quitarRol(
    @Param('id') id: string,
    @Param('rol_id') rolId: string,
  ) {
    await this.usersService.quitarRol(Number(id), Number(rolId));
  }

  @Post(':id/restablecer-contrasena')
  @HttpCode(HttpStatus.NO_CONTENT)
  async restablecerContrasena(
    @Param('id') id: string,
    @Body() body: ContrasenaTemporal,
  ) {
    await this.usersService.restablecerContrasenaAdmin(
      Number(id),
      body.contrasena_temporal,
    );
  }
}
