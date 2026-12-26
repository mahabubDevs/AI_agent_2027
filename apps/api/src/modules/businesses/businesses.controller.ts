import { Body, Controller, Get, Put } from '@nestjs/common';
import { z } from 'zod';
import { Zod } from '../../common/validation/zod.pipe';
import { autoReplyDto, profileDto } from './businesses.dto';
import { BusinessesService } from './businesses.service';

@Controller('business')
export class BusinessesController {
  constructor(private readonly businesses: BusinessesService) {}

  @Get('profile')
  async profile() {
    const { name, industry, status, handoverMessage, retentionDays } = await this.businesses.current();
    return { name, industry, status, handoverMessage, retentionDays };
  }

  @Put('profile')
  update(@Body(new Zod(profileDto)) body: z.infer<typeof profileDto>) {
    return this.businesses.update(body);
  }

  @Get('auto-reply')
  async autoReply() {
    return { on: (await this.businesses.current()).autoReply !== false };
  }

  @Put('auto-reply')
  setAutoReply(@Body(new Zod(autoReplyDto)) { on }: z.infer<typeof autoReplyDto>) {
    return this.businesses.update({ autoReply: on });
  }

  @Get('export')
  export() {
    return this.businesses.exportData();
  }
}
