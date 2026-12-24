import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AiModule } from '../ai/ai.module';
import { BillingModule } from '../billing/billing.module';
import { BusinessesModule } from '../businesses/businesses.module';
import { ChannelsModule } from '../channels/channels.module';
import { ConversationsModule } from '../conversations/conversations.module';
import { AdminAnalyticsController } from './admin-analytics.controller';
import { AnalyticsController } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import { BusinessDailyStats, BusinessDailyStatsSchema, PlatformDailyStats, PlatformDailyStatsSchema } from './stats.schemas';
import { StatsService } from './stats.service';

@Module({
  imports: [
    AiModule, BillingModule, BusinessesModule, ChannelsModule, ConversationsModule,
    MongooseModule.forFeature([
      { name: BusinessDailyStats.name, schema: BusinessDailyStatsSchema },
      { name: PlatformDailyStats.name, schema: PlatformDailyStatsSchema },
    ]),
  ],
  controllers: [AnalyticsController, AdminAnalyticsController],
  providers: [AnalyticsService, StatsService],
})
export class AnalyticsModule {}
