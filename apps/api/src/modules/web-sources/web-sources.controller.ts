import { Body, Controller, Delete, Get, HttpCode, Param, Post } from '@nestjs/common';
import { z } from 'zod';
import { ObjectIdPipe, Zod } from '../../common/validation/zod.pipe';
import { pageDto, websiteDto } from './web-sources.dto';
import { WebSourcesService } from './web-sources.service';

@Controller('web-sources')
export class WebSourcesController {
  constructor(private readonly web: WebSourcesService) {}

  @Get()
  list() {
    return this.web.list();
  }

  @Post('website')
  addWebsite(@Body(new Zod(websiteDto)) body: z.infer<typeof websiteDto>) {
    return this.web.addWebsite(body.address);
  }

  @Post('page')
  addPage(@Body(new Zod(pageDto)) body: z.infer<typeof pageDto>) {
    return this.web.addPage(body.channelId);
  }

  @Post(':id/read') @HttpCode(204)
  readAgain(@Param('id', ObjectIdPipe) id: string) {
    return this.web.readAgain(id);
  }

  @Delete(':id')
  remove(@Param('id', ObjectIdPipe) id: string) {
    return this.web.remove(id);
  }
}
