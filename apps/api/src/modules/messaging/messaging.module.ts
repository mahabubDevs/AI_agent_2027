import { Module } from '@nestjs/common';
import { AiModule } from '../ai/ai.module';
import { AlertsModule } from '../alerts/alerts.module';
import { BillingModule } from '../billing/billing.module';
import { BusinessesModule } from '../businesses/businesses.module';
import { ChannelsModule } from '../channels/channels.module';
import { ConversationsModule } from '../conversations/conversations.module';
import { KnowledgeModule } from '../knowledge/knowledge.module';
import { MetaAppModule } from '../meta-app/meta-app.module';
import { PlatformAppModule } from '../platform-app/platform-app.module';
import { WebSourcesModule } from '../web-sources/web-sources.module';
import { IngestService } from './ingest.service';
import { PipelineService } from './pipeline.service';
import { BasicReplyEngine, ReplyEngine } from './reply-engine';
import { WebhookController } from './webhook.controller';
import { WorkerService } from './worker.service';

@Module({
  imports: [AiModule, AlertsModule, BillingModule, BusinessesModule, ChannelsModule, ConversationsModule, KnowledgeModule, MetaAppModule, PlatformAppModule, WebSourcesModule],
  controllers: [WebhookController],
  providers: [IngestService, PipelineService, WorkerService, { provide: ReplyEngine, useClass: BasicReplyEngine }],
})
export class MessagingModule {}
