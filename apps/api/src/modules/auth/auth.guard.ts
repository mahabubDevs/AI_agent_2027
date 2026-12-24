import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES } from '../../common/auth/decorators';
import { AuthService } from './auth.service';

/** Deny by default: a route with no @Roles is open to business admins only. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const roles = this.reflector.getAllAndOverride<string[]>(ROLES, [context.getHandler(), context.getClass()]) ?? ['business_admin'];
    if (roles.includes('public')) return true;
    const request = context.switchToHttp().getRequest();
    const user = await this.auth.verify(String(request.headers.authorization ?? '').replace(/^Bearer /, ''));
    if (!user) throw new UnauthorizedException('Please sign in');
    if (!roles.includes(user.role)) throw new ForbiddenException();
    request.user = user;
    return true;
  }
}
