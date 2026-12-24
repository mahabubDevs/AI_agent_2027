import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuditModule } from '../audit/audit.module';
import { BusinessesModule } from '../businesses/businesses.module';
import { AdminBillingController } from './admin-billing.controller';
import { PaymentRequest, PaymentRequestSchema, SubscriptionEvent, SubscriptionEventSchema, UsageCounter, UsageCounterSchema } from './billing.schemas';
import { BillingController } from './billing.controller';
import { BillingService } from './billing.service';
import { Plan, PlanSchema } from './plan.schema';

@Module({
  imports: [
    BusinessesModule,
    AuditModule,
    MongooseModule.forFeature([
      { name: Plan.name, schema: PlanSchema },
      { name: PaymentRequest.name, schema: PaymentRequestSchema },
      { name: SubscriptionEvent.name, schema: SubscriptionEventSchema },
      { name: UsageCounter.name, schema: UsageCounterSchema },
    ]),
  ],
  controllers: [BillingController, AdminBillingController],
  providers: [BillingService],
  exports: [BillingService, MongooseModule],
})
export class BillingModule {}
