import { Body, Controller, Get, Put } from '@nestjs/common';
import { z } from 'zod';
import { Roles } from '../../common/auth/decorators';
import { Zod } from '../../common/validation/zod.pipe';
import { PlatformAppService } from './platform-app.service';

const digits = z.string().trim().regex(/^\d{5,30}$/, 'Numbers only');
const appDto = z.object({
  appId: digits,
  appSecret: z.string().trim().min(16).max(200).optional(),
  configId: digits.nullable().default(null),
});

@Controller('admin/meta-app')
@Roles('super_admin')
export class PlatformAppController {
  constructor(private readonly app: PlatformAppService) {}

  @Get()
  view() {
    return this.app.view();
  }

  @Put()
  save(@Body(new Zod(appDto)) body: z.infer<typeof appDto>) {
    return this.app.save(body);
  }
}
