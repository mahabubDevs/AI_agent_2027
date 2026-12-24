import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser } from '../../common/auth/decorators';
import { AuthUser } from '../../common/auth/roles';
import { ObjectIdPipe, Zod } from '../../common/validation/zod.pipe';
import { AuditService } from '../audit/audit.service';
import { AccessService } from './access.service';

const approveDto = z.object({ hours: z.number().int().min(1).max(72) });

/** The business side. */
@Controller('access-requests')
export class AccessController {
  constructor(private readonly access: AccessService, private readonly audit: AuditService) {}

  @Get()
  list() {
    return this.access.list();
  }

  @Post(':id/approve') @HttpCode(204)
  async approve(@CurrentUser() user: AuthUser, @Param('id', ObjectIdPipe) id: string,
    @Body(new Zod(approveDto)) body: z.infer<typeof approveDto>) {
    await this.access.decide(id, 'approved', body.hours);
    await this.audit.record(user, 'access.approved', { id, hours: body.hours });
  }

  @Post(':id/deny') @HttpCode(204)
  async deny(@CurrentUser() user: AuthUser, @Param('id', ObjectIdPipe) id: string) {
    await this.access.decide(id, 'denied');
    await this.audit.record(user, 'access.denied', { id });
  }

  @Post(':id/revoke') @HttpCode(204)
  async revoke(@CurrentUser() user: AuthUser, @Param('id', ObjectIdPipe) id: string) {
    await this.access.decide(id, 'revoked');
    await this.audit.record(user, 'access.revoked', { id });
  }
}
