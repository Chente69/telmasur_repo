export class Credenciales {
  correo!: string;
  contrasena!: string;
}

export class SesionIniciada {
  token_acceso!: string;
  tipo_token!: 'Bearer';
  expira_en!: string;
  csrf_token!: string;
  usuario!: {
    id: number;
    correo: string;
    primer_nombre: string;
    segundo_nombre?: string | null;
    primer_apellido: string;
    segundo_apellido?: string | null;
    esta_activo: boolean;
    debe_cambiar_contrasena: boolean;
    roles: Array<{ id: number; nombre: string }>;
  };
}

export class TokenAcceso {
  token_acceso!: string;
  tipo_token!: 'Bearer';
  expira_en!: string;
}
