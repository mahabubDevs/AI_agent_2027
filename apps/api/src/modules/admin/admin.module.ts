import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { AuditModule } from '../audit/audit.module';
import { BillingModule } from '../billing/billing.module';
import { BusinessesModule } from '../businesses/businesses.module';
import { ChannelsModule } from '../channels/channels.module';
import { AdminBusinessesController } from './admin-businesses.controller';
import { AdminBusinessesService } from './admin-businesses.service';

@Module({
  imports: [AiModule, AuditModule, BillingModule, BusinessesModule, ChannelsModule],
  controllers: [AdminBusinessesController],
  providers: [AdminBusinessesService],
})
export class AdminModule {}
