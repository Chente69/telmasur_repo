import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';

@Injectable()
export class CsrfGuard implements CanActivate {
  constructor() {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const csrfToken = request.headers['x-csrf-token'];

    // El guard verifica presencia y consistencia basic
    // La validación criptográfica completa ocurre en el middleware
    if (!csrfToken) {
      return false;
    }

    // Validación básica de presencia - el middleware hará la comparación
    return true;
  }
}