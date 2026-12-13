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

export class SesionIniciada {
  token_acceso!: string;
  tipo_token!: 'Bearer';
  expira_en!: string;
  csrf_token!: string;
  usuario!: UsuarioDto;
}

export class TokenAcceso {
  token_acceso!: string;
  tipo_token!: 'Bearer';
  expira_en!: string;
}

export class CambioContrasena {
  contrasena_actual!: string;
  contrasena_nueva!: string;
}

export class Restablecimiento {
  token!: string;
  contrasena_nueva!: string;
}

export class SolicitudRestablecimiento {
  correo!: string;
}
