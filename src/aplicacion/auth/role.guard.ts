import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';

@Injectable()
export class RoleGuard implements CanActivate {
  constructor() {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const userRole = request.user?.role;

    if (!userRole) {
      return false;
    }

    // Endpoints con 'Admin' en el nombre requieren rol ADMIN
    const handlerName = context.getHandler().name || '';
    const requiereAdmin = handlerName.includes('Admin');

    if (requiereAdmin && userRole !== 'ADMIN') {
      return false;
    }

    return true;
  }
}