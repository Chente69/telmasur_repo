export class Credenciales {
  correo!: string;
  contrasena!: string;
}

export interface RolRef {
  id: number;
  nombre: string;
}

export interface UsuarioDto {
  id: number;
  correo: string;
  primer_nombre: string;
  segundo_nombre: string | null;
  primer_apellido: string;
  segundo_apellido: string | null;
  esta_activo: boolean;
  debe_cambiar_contrasena: boolean;
  roles: RolRef[];
  creado_en: string;
  actualizado_en: string;
}

export interface PaginaUsuariosDto {
  datos: UsuarioDto[];
  meta: {
    pagina: number;
    por_pagina: number;
    total: number;
  };
}

export interface TokenAcceso {
  token_acceso: string;
  tipo_token: 'Bearer';
  expira_en: string;
}

export interface SesionIniciada extends TokenAcceso {
  csrf_token: string;
  usuario: UsuarioDto;
}

export interface AltaUsuario {
  correo: string;
  primer_nombre: string;
  segundo_nombre?: string | null;
  primer_apellido: string;
  segundo_apellido?: string | null;
  contrasena_temporal: string;
  roles?: number[];
}

export interface EdicionUsuario {
  primer_nombre: string;
  segundo_nombre: string | null;
  primer_apellido: string;
  segundo_apellido: string | null;
  correo: string;
  esta_activo: boolean;
}

export interface AsignacionRoles {
  roles: number[];
}

export interface ContrasenaTemporal {
  contrasena_temporal: string;
}

export interface CambioContrasena {
  contrasena_actual: string;
  contrasena_nueva: string;
}
