import { Injectable, NestMiddleware } from '@nestjs/common';

@Injectable()
export class CsrfMiddleware implements NestMiddleware {
  use(req: any, res: any, next: Function) {
    // CSRF solo para métodos que modifican estado
    if (req.method === 'GET' || req.method === 'OPTIONS') {
      return next();
    }

    // Validar presencia de token CSRF
    const csrfToken = req.headers['x-csrf-token'];
    const cookieToken = req.cookies?.['csrf_token'];

    if (!csrfToken && !cookieToken) {
      return res.status(401).json({
        status: 'error',
        message: 'Token CSRF requerido',
      });
    }

    // Validación criptográfica: comparar los tokens
    if (csrfToken && cookieToken) {
      // El token del header debe coincidir con el de la cookie
      if (csrfToken !== cookieToken) {
        return res.status(401).json({
          status: 'error',
          message: 'Token CSRF no válido',
        });
      }
    } else {
      // Si solo hay uno, también es error
      return res.status(401).json({
        status: 'error',
        message: 'Token CSRF incompleto',
      });
    }

    next();
  }
}