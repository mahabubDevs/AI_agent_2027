import { Body, Controller, Get, HttpCode, Post, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { z } from 'zod';
import { CurrentUser, Roles } from '../../common/auth/decorators';
import { AuthUser } from '../../common/auth/roles';
import { Zod } from '../../common/validation/zod.pipe';
import { loginDto, passwordDto, registerDto } from './auth.dto';
import { AuthService } from './auth.service';

@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('auth/register') @Roles('public') @UseGuards(ThrottlerGuard) @Throttle({ default: { limit: 10, ttl: 60_000 } })
  register(@Body(new Zod(registerDto)) body: z.infer<typeof registerDto>) {
    return this.auth.register(body);
  }

  @Post('auth/login') @HttpCode(200) @Roles('public') @UseGuards(ThrottlerGuard) @Throttle({ default: { limit: 10, ttl: 60_000 } })
  login(@Body(new Zod(loginDto)) body: z.infer<typeof loginDto>) {
    return this.auth.login(body.email, body.password);
  }

  @Post('admin/login') @HttpCode(200) @Roles('public') @UseGuards(ThrottlerGuard) @Throttle({ default: { limit: 5, ttl: 60_000 } })
  adminLogin(@Body(new Zod(loginDto)) body: z.infer<typeof loginDto>) {
    return this.auth.adminLogin(body.email, body.password);
  }

  @Post('auth/password') @HttpCode(200) @Roles('super_admin', 'business_admin', 'agent')
  @UseGuards(ThrottlerGuard) @Throttle({ default: { limit: 5, ttl: 60_000 } })
  changePassword(@CurrentUser() user: AuthUser, @Body(new Zod(passwordDto)) body: z.infer<typeof passwordDto>) {
    return this.auth.changePassword(user, body.currentPassword, body.newPassword);
  }

  @Get('me') @Roles('super_admin', 'business_admin', 'agent')
  me(@CurrentUser() user: AuthUser) {
    return { role: user.role };
  }
}
