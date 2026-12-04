import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { CsrfMiddleware } from '../infraestructura/middleware/csrf.middleware';

@Injectable()
export class CsrfGuard implements CanActivate {
  constructor() {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const csrfToken = request.headers['x-csrf-token'];

    if (!csrfToken) {
      return false;
    }

    // Validación básica de presencia
    return true;
  }
}