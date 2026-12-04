export class ChangePasswordDto {
  oldPassword: string;
  newPassword: string;
}

export class UserProfileDto {
  id: number;
  primerNombre: string;
  segundoNombre?: string;
  primerApellido: string;
  segundoApellido?: string;
  email: string;
  esActivo: boolean;
  debeCambiarContrasena: boolean;
}