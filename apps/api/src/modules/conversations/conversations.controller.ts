import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser, Roles } from '../../common/auth/decorators';
import { AuthUser } from '../../common/auth/roles';
import { ObjectIdPipe, text, Zod } from '../../common/validation/zod.pipe';
import { AuditService } from '../audit/audit.service';
import { ConversationsService } from './conversations.service';

const replyDto = z.object({ text: text(2000), teach: z.boolean().default(false) });

@Controller('conversations')
@Roles('business_admin', 'agent')
export class ConversationsController {
  constructor(private readonly conversations: ConversationsService, private readonly audit: AuditService) {}

  @Get()
  list() {
    return this.conversations.list();
  }

  @Get('history') @Roles('business_admin')
  history() {
    return this.conversations.history();
  }

  @Get(':id')
  show(@Param('id', ObjectIdPipe) id: string) {
    return this.conversations.show(id);
  }

  @Post(':id/takeover') @HttpCode(204)
  takeover(@CurrentUser() user: AuthUser, @Param('id', ObjectIdPipe) id: string) {
    return this.setMode(user, id, 'human');
  }

  @Post(':id/handback') @HttpCode(204)
  handback(@CurrentUser() user: AuthUser, @Param('id', ObjectIdPipe) id: string) {
    return this.setMode(user, id, 'ai');
  }

  @Post(':id/reply') @HttpCode(204)
  reply(@CurrentUser() user: AuthUser, @Param('id', ObjectIdPipe) id: string, @Body(new Zod(replyDto)) body: z.infer<typeof replyDto>) {
    return this.conversations.reply(id, body.text, body.teach && user.role === 'business_admin');
  }

  private async setMode(user: AuthUser, id: string, mode: 'ai' | 'human') {
    await this.conversations.setMode(id, mode);
    await this.audit.record(user, mode === 'human' ? 'conversation.takeover' : 'conversation.handback', { id });
  }
}
