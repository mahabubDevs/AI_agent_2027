import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { runInTenant } from '../../core/database/tenant-context';
import { AuthUser } from './roles';

/** Puts the signed-in business into the tenant context for the whole request. */
@Injectable()
export class TenantInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const user: AuthUser | undefined = context.switchToHttp().getRequest().user;
    if (!user?.tenantId) return next.handle();
    return new Observable((subscriber) => {
      void runInTenant(user.tenantId, async () => void next.handle().subscribe(subscriber));
    });
  }
}
