import { Body, Controller, Get, HttpCode, Put } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser } from '../../common/auth/decorators';
import { AuthUser } from '../../common/auth/roles';
import { Zod } from '../../common/validation/zod.pipe';
import { AuditService } from '../audit/audit.service';
import { MetaAppService } from './meta-app.service';

const secretDto = z.object({ appSecret: z.string().trim().min(16).max(200) });

@Controller('meta-app')
export class MetaAppController {
  constructor(private readonly metaApp: MetaAppService, private readonly audit: AuditService) {}

  @Get()
  view() {
    return this.metaApp.view();
  }

  @Put() @HttpCode(204)
  async save(@CurrentUser() user: AuthUser, @Body(new Zod(secretDto)) body: z.infer<typeof secretDto>) {
    await this.metaApp.saveSecret(body.appSecret);
    await this.audit.record(user, 'meta_app.secret_saved');
  }
}
