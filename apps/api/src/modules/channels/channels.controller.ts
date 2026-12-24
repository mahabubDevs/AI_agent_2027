import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser } from '../../common/auth/decorators';
import { AuthUser } from '../../common/auth/roles';
import { ObjectIdPipe, text, Zod } from '../../common/validation/zod.pipe';
import { AuditService } from '../audit/audit.service';
import { ChannelsService } from './channels.service';
import { ConnectionCheckService } from './connection-check.service';
import { PastCommentsService } from './past-comments.service';

const connectDto = z.object({
  type: z.enum(['facebook', 'whatsapp']),
  externalId: z.string().trim().regex(/^\d{5,30}$/, 'Use the Page ID: numbers only'),
  name: text(120),
  accessToken: text(1000),
  commentMode: z.enum(['off', 'public', 'private']).default('off'),
});
const webhookDto = z.object({ address: z.url({ protocol: /^https?$/ }).max(300) });
const updateDto = z.object({ automation: z.boolean().optional(), commentMode: z.enum(['off', 'public', 'private']).optional() });

@Controller('channels')
export class ChannelsController {
  constructor(
    private readonly channels: ChannelsService, private readonly checks: ConnectionCheckService,
    private readonly pastComments: PastCommentsService, private readonly audit: AuditService,
  ) {}

  @Get()
  list() {
    return this.channels.list();
  }

  @Post()
  async connect(@CurrentUser() user: AuthUser, @Body(new Zod(connectDto)) body: z.infer<typeof connectDto>) {
    const result = await this.channels.connect(body);
    await this.audit.record(user, 'channel.connected', { type: body.type, externalId: body.externalId });
    return result;
  }

  @Patch(':id')
  update(@Param('id', ObjectIdPipe) id: string, @Body(new Zod(updateDto)) body: z.infer<typeof updateDto>) {
    return this.channels.update(id, body);
  }

  @Get(':id/past-comments')
  readPastComments(@Param('id', ObjectIdPipe) id: string) {
    return this.pastComments.read(id);
  }

  @Post(':id/check') @HttpCode(200)
  check(@Param('id', ObjectIdPipe) id: string) {
    return this.checks.check(id);
  }

  @Post(':id/webhook') @HttpCode(200)
  async setUpWebhook(@CurrentUser() user: AuthUser, @Param('id', ObjectIdPipe) id: string, @Body(new Zod(webhookDto)) body: z.infer<typeof webhookDto>) {
    const results = await this.checks.setUpWebhook(id, body.address);
    await this.audit.record(user, 'meta_app.webhook_set', { address: body.address });
    return results;
  }

  @Delete(':id')
  async disconnect(@CurrentUser() user: AuthUser, @Param('id', ObjectIdPipe) id: string) {
    await this.channels.disconnect(id);
    await this.audit.record(user, 'channel.disconnected', { id });
  }
}
