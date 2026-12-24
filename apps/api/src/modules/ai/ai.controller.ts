import { Body, Controller, Delete, Get, HttpCode, Post, Put, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { z } from 'zod';
import { CurrentUser } from '../../common/auth/decorators';
import { AuthUser } from '../../common/auth/roles';
import { Zod } from '../../common/validation/zod.pipe';
import { AuditService } from '../audit/audit.service';
import { settingsDto } from './ai.dto';
import { AiService } from './ai.service';

@Controller('ai-settings')
export class AiController {
  constructor(private readonly ai: AiService, private readonly audit: AuditService) {}

  @Get()
  view() {
    return this.ai.view();
  }

  @Put()
  async save(@CurrentUser() user: AuthUser, @Body(new Zod(settingsDto)) body: z.infer<typeof settingsDto>) {
    await this.ai.save(body);
    await this.audit.record(user, 'ai_settings.saved', { provider: body.provider, keyChanged: !!body.apiKey });
  }

  @Delete('key')
  async deleteKey(@CurrentUser() user: AuthUser) {
    await this.ai.deleteKey();
    await this.audit.record(user, 'ai_key.deleted');
  }

  @Post('test') @HttpCode(200) @UseGuards(ThrottlerGuard) @Throttle({ default: { limit: 10, ttl: 60_000 } })
  test() {
    return this.ai.test();
  }
}
