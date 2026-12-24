import { Body, Controller, Get, HttpCode, Param, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { CurrentUser, Roles } from '../../common/auth/decorators';
import { AuthUser } from '../../common/auth/roles';
import { ObjectIdPipe, Zod } from '../../common/validation/zod.pipe';
import { env } from '../../core/config/env';
import { AuditService } from '../audit/audit.service';
import { FacebookLoginService } from './facebook-login.service';

const COOKIE = 'fb_login';
const PATH = '/api/facebook';
const connectDto = z.object({ pageId: z.string().regex(/^\d{5,30}$/), commentMode: z.enum(['off', 'public', 'private']).default('public') });

@Controller('facebook')
export class FacebookLoginController {
  constructor(private readonly login: FacebookLoginService, private readonly audit: AuditService) {}

  @Get('status')
  status() {
    return this.login.ready();
  }

  @Post('start') @HttpCode(200) @UseGuards(ThrottlerGuard) @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async start(@Res({ passthrough: true }) res: Response) {
    const { url, browserKey } = await this.login.start();
    // Lax: sent when Facebook brings the visitor back, not with requests made by other sites.
    res.cookie(COOKIE, browserKey, { httpOnly: true, sameSite: 'lax', secure: !!env.publicUrl?.startsWith('https:'), path: PATH, maxAge: 15 * 60_000 });
    return { url };
  }

  @Get('callback') @Roles('public')
  async callback(@Req() req: Request, @Query() query: Record<string, string>, @Res() res: Response) {
    const browserKey = req.headers.cookie?.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
    const id = await this.login.finish(query, browserKey);
    res.clearCookie(COOKIE, { path: PATH });
    res.setHeader('referrer-policy', 'no-referrer');
    // Without a state but with an error code, Facebook refused the Meta app's own settings, not the visitor.
    const problem = query.error_code && !query.state ? 'setup' : 'failed';
    res.redirect(302, `${env.publicUrl ?? ''}/channels?facebook=${id ?? problem}`);
  }

  @Get('logins/:id')
  choices(@Param('id', ObjectIdPipe) id: string) {
    return this.login.choices(id);
  }

  @Post('logins/:id/connect') @HttpCode(200)
  async connect(@CurrentUser() user: AuthUser, @Param('id', ObjectIdPipe) id: string, @Body(new Zod(connectDto)) body: z.infer<typeof connectDto>) {
    const result = await this.login.connect(id, body.pageId, body.commentMode);
    await this.audit.record(user, 'channel.connected', { type: 'facebook', externalId: body.pageId, by: 'facebook_login' });
    return result;
  }
}
