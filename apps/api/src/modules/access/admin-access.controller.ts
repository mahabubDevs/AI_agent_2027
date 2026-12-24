import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser, Roles } from '../../common/auth/decorators';
import { AuthUser } from '../../common/auth/roles';
import { objectId, ObjectIdPipe, text, Zod } from '../../common/validation/zod.pipe';
import { AccessService } from './access.service';

const requestDto = z.object({ businessId: objectId, reason: text(500) });

@Controller('admin/access')
@Roles('super_admin')
export class AdminAccessController {
  constructor(private readonly access: AccessService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.access.listForAdmin(user);
  }

  @Post()
  request(@CurrentUser() user: AuthUser, @Body(new Zod(requestDto)) body: z.infer<typeof requestDto>) {
    return this.access.request(user, body.businessId, body.reason);
  }

  @Get(':id/conversations')
  conversations(@CurrentUser() user: AuthUser, @Param('id', ObjectIdPipe) id: string) {
    return this.access.listConversations(user, id);
  }

  @Get(':id/conversations/:conversationId')
  conversation(@CurrentUser() user: AuthUser, @Param('id', ObjectIdPipe) id: string,
    @Param('conversationId', ObjectIdPipe) conversationId: string) {
    return this.access.showConversation(user, id, conversationId);
  }

  @Get(':id/documents')
  documents(@CurrentUser() user: AuthUser, @Param('id', ObjectIdPipe) id: string) {
    return this.access.listDocuments(user, id);
  }
}
