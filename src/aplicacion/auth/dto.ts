export class LoginDto {
  email!: string;
  password!: string;
}

export class RefreshDto {
  token!: string;
}

export class LogoutDto {
  token!: string;
}