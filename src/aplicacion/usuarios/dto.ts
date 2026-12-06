export class UserCreateDto {
  primerNombre!: string;
  segundoNombre?: string;
  primerApellido!: string;
  segundoApellido?: string;
  email!: string;
  clave!: string;
  rolIds?: number[];
}

export class UserUpdateDto {
  primerNombre?: string;
  segundoNombre?: string;
  primerApellido?: string;
  segundoApellido?: string;
  email?: string;
  clave?: string;
  estaActivo?: boolean;
}

export class UserResponseDto {
  id!: number;
  primerNombre!: string;
  segundoNombre?: string;
  primerApellido!: string;
  segundoApellido?: string;
  email!: string;
  estaActivo!: boolean;
  debeCambiarContrasena!: boolean;
  roles!: string[];
}