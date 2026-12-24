import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser } from '../../common/auth/decorators';
import { AuthUser } from '../../common/auth/roles';
import { Zod } from '../../common/validation/zod.pipe';
import { AuditService } from '../audit/audit.service';
import { paymentDto } from './billing.dto';
import { BillingService } from './billing.service';

@Controller('billing')
export class BillingController {
  constructor(private readonly billing: BillingService, private readonly audit: AuditService) {}

  @Get()
  overview() {
    return this.billing.overview();
  }

  @Post('request')
  async request(@CurrentUser() user: AuthUser, @Body(new Zod(paymentDto)) body: z.infer<typeof paymentDto>) {
    await this.billing.requestPlan(body);
    await this.audit.record(user, 'billing.requested', { planId: body.planId });
  }

  @Post('cancel') @HttpCode(204)
  async cancel(@CurrentUser() user: AuthUser) {
    await this.billing.cancel();
    await this.audit.record(user, 'billing.cancelled');
  }
}
