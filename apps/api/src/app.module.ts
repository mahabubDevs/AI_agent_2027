import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { TenantInterceptor } from './common/auth/tenant.interceptor';
import { DatabaseModule } from './core/database/database.module';
import { AccessModule } from './modules/access/access.module';
import { AdminModule } from './modules/admin/admin.module';
import { AiModule } from './modules/ai/ai.module';
import { AlertsModule } from './modules/alerts/alerts.module';
import { AnalyticsModule } from './modules/analytics/analytics.module';
import { AnnouncementsModule } from './modules/announcements/announcements.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { BillingModule } from './modules/billing/billing.module';
import { BusinessesModule } from './modules/businesses/businesses.module';
import { ChannelsModule } from './modules/channels/channels.module';
import { ConversationsModule } from './modules/conversations/conversations.module';
import { DocumentsModule } from './modules/documents/documents.module';
import { FaqsModule } from './modules/faqs/faqs.module';
import { FacebookLoginModule } from './modules/facebook-login/facebook-login.module';
import { HealthModule } from './modules/health/health.module';
import { MetaAppModule } from './modules/meta-app/meta-app.module';
import { MessagingModule } from './modules/messaging/messaging.module';
import { PlatformAppModule } from './modules/platform-app/platform-app.module';
import { ProductsModule } from './modules/products/products.module';
import { StaffModule } from './modules/staff/staff.module';
import { WebSourcesModule } from './modules/web-sources/web-sources.module';

@Module({
  imports: [
    DatabaseModule,
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    AuthModule, StaffModule, BusinessesModule, BillingModule, AuditModule, AlertsModule,
    AiModule, ChannelsModule, ProductsModule, FaqsModule, DocumentsModule, AnnouncementsModule, WebSourcesModule,
    ConversationsModule, MessagingModule, MetaAppModule, PlatformAppModule, FacebookLoginModule,
    AnalyticsModule, AdminModule, AccessModule, HealthModule,
  ],
  providers: [{ provide: APP_INTERCEPTOR, useClass: TenantInterceptor }],
})
export class AppModule {}
