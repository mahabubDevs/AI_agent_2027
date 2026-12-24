import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuditModule } from '../audit/audit.module';
import { BillingModule } from '../billing/billing.module';
import { BusinessesModule } from '../businesses/businesses.module';
import { MetaAppModule } from '../meta-app/meta-app.module';
import { PlatformAppModule } from '../platform-app/platform-app.module';
import { Channel, ChannelSchema } from './channel.schema';
import { ChannelsController } from './channels.controller';
import { ChannelsService } from './channels.service';
import { ConnectionCheckService } from './connection-check.service';
import { MetaClient } from './meta.client';
import { PageTokenService } from './page-token.service';
import { PastCommentsService } from './past-comments.service';

@Module({
  imports: [AuditModule, BillingModule, BusinessesModule, MetaAppModule, PlatformAppModule, MongooseModule.forFeature([{ name: Channel.name, schema: ChannelSchema }])],
  controllers: [ChannelsController],
  providers: [ChannelsService, ConnectionCheckService, PageTokenService, PastCommentsService, MetaClient],
  exports: [ChannelsService, MongooseModule],
})
export class ChannelsModule {}
