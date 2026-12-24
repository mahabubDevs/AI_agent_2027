import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AlertsModule } from '../alerts/alerts.module';
import { AuditModule } from '../audit/audit.module';
import { BillingModule } from '../billing/billing.module';
import { BusinessesModule } from '../businesses/businesses.module';
import { AdminPricingController } from './admin-pricing.controller';
import { AiController } from './ai.controller';
import { AiCredential, AiCredentialSchema, AiRequestLog, AiRequestLogSchema, AiSettings, AiSettingsSchema, ModelPrice, ModelPriceSchema } from './ai.schemas';
import { AiService } from './ai.service';

@Module({
  imports: [
    AlertsModule, AuditModule, BillingModule, BusinessesModule,
    MongooseModule.forFeature([
      { name: AiSettings.name, schema: AiSettingsSchema },
      { name: AiCredential.name, schema: AiCredentialSchema },
      { name: AiRequestLog.name, schema: AiRequestLogSchema },
      { name: ModelPrice.name, schema: ModelPriceSchema },
    ]),
  ],
  controllers: [AiController, AdminPricingController],
  providers: [AiService],
  exports: [AiService, MongooseModule],
})
export class AiModule {}
