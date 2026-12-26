import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser, Roles } from '../../common/auth/decorators';
import { AuthUser } from '../../common/auth/roles';
import { objectId, ObjectIdPipe, Zod } from '../../common/validation/zod.pipe';
import { AuditService } from '../audit/audit.service';
import { BillingService } from '../billing/billing.service';
import { AdminBusinessesService } from './admin-businesses.service';

const updateDto = z.object({
  status: z.enum(['active', 'suspended']).optional(),
  billingStatus: z.enum(['trial', 'paid', 'inactive']).optional(),
  planId: objectId.nullable().optional(),
  /** The last day the subscription works. */
  validUntil: z.iso.date().optional(),
});

@Controller('admin/businesses')
@Roles('super_admin')
export class AdminBusinessesController {
  constructor(
    private readonly businesses: AdminBusinessesService,
    private readonly billing: BillingService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  list() {
    return this.businesses.list();
  }

  @Patch(':id')
  async update(@CurrentUser() user: AuthUser, @Param('id', ObjectIdPipe) id: string,
    @Body(new Zod(updateDto)) body: z.infer<typeof updateDto>) {
    if (body.status) await this.businesses.setStatus(id, body.status);
    if (body.billingStatus) await this.billing.setStatus(id, body.billingStatus, body.planId);
    if (body.validUntil) await this.billing.setValidUntil(id, body.validUntil);
    await this.audit.record(user, 'business.updated', body, id);
  }
}
