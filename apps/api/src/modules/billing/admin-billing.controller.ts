import { Body, Controller, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser, Roles } from '../../common/auth/decorators';
import { AuthUser } from '../../common/auth/roles';
import { ObjectIdPipe, Zod } from '../../common/validation/zod.pipe';
import { AuditService } from '../audit/audit.service';
import { planDto } from './billing.dto';
import { BillingService } from './billing.service';

@Controller('admin')
@Roles('super_admin')
export class AdminBillingController {
  constructor(private readonly billing: BillingService, private readonly audit: AuditService) {}

  @Get('plans')
  plans() {
    return this.billing.listPlans();
  }

  @Post('plans')
  create(@Body(new Zod(planDto)) body: z.infer<typeof planDto>) {
    return this.billing.savePlan(body);
  }

  @Put('plans/:id')
  update(@Param('id', ObjectIdPipe) id: string, @Body(new Zod(planDto)) body: z.infer<typeof planDto>) {
    return this.billing.savePlan(body, id);
  }

  @Get('payments')
  payments() {
    return this.billing.listPayments();
  }

  @Post('payments/:id/approve') @HttpCode(204)
  approve(@CurrentUser() user: AuthUser, @Param('id', ObjectIdPipe) id: string) {
    return this.decide(user, id, true);
  }

  @Post('payments/:id/reject') @HttpCode(204)
  reject(@CurrentUser() user: AuthUser, @Param('id', ObjectIdPipe) id: string) {
    return this.decide(user, id, false);
  }

  private async decide(user: AuthUser, id: string, approve: boolean) {
    const tenantId = await this.billing.decidePayment(id, approve);
    await this.audit.record(user, approve ? 'billing.approved' : 'billing.rejected', { requestId: id }, tenantId);
  }
}
