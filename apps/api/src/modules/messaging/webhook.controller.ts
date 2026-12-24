import { Controller, ForbiddenException, Get, Header, HttpCode, Param, Post, Query, RawBodyRequest, Req } from '@nestjs/common';
import type { Request } from 'express';
import { Roles } from '../../common/auth/decorators';
import { MetaAppService } from '../meta-app/meta-app.service';
import { PlatformAppService } from '../platform-app/platform-app.service';
import { IngestService } from './ingest.service';
import { parseWebhook, validSignature } from './webhook.parser';

/** One address for the platform's Meta app, and one for each business that uses its own. */
@Controller('webhooks/meta/:key')
@Roles('public')
export class WebhookController {
  constructor(private readonly ingest: IngestService, private readonly metaApps: MetaAppService, private readonly platform: PlatformAppService) {}

  private async owner(key: string) {
    return (await this.metaApps.byWebhookKey(key)) ?? this.platform.byWebhookKey(key);
  }

  @Get() @Header('content-type', 'text/plain')
  async verify(@Param('key') key: string, @Query() query: Record<string, string>) {
    const app = await this.owner(key);
    if (!app || query['hub.mode'] !== 'subscribe' || query['hub.verify_token'] !== app.verifyToken) throw new ForbiddenException();
    return query['hub.challenge'];
  }

  /** Stores and queues, then answers at once. The worker produces the replies. */
  @Post() @HttpCode(200)
  async receive(@Param('key') key: string, @Req() req: RawBodyRequest<Request>) {
    const app = await this.owner(key);
    if (!app?.appSecret || !req.rawBody || !validSignature(req.rawBody, req.header('x-hub-signature-256'), app.appSecret)) {
      throw new ForbiddenException();
    }
    for (const message of parseWebhook(req.body)) await this.ingest.ingest(message, app.tenantId);
  }
}
