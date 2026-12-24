import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { z } from 'zod';
import { ObjectIdPipe, Zod } from '../../common/validation/zod.pipe';
import { bulkFaqDto, faqDto } from './faqs.dto';
import { FaqsService } from './faqs.service';

@Controller('faqs')
export class FaqsController {
  constructor(private readonly faqs: FaqsService) {}

  @Get()
  list() {
    return this.faqs.list();
  }

  @Post()
  create(@Body(new Zod(faqDto)) body: z.infer<typeof faqDto>) {
    return this.faqs.create(body);
  }

  @Post('bulk')
  createMany(@Body(new Zod(bulkFaqDto)) body: z.infer<typeof bulkFaqDto>) {
    return this.faqs.createMany(body.items);
  }

  @Put(':id')
  update(@Param('id', ObjectIdPipe) id: string, @Body(new Zod(faqDto)) body: z.infer<typeof faqDto>) {
    return this.faqs.update(id, body);
  }

  @Delete(':id')
  remove(@Param('id', ObjectIdPipe) id: string) {
    return this.faqs.remove(id);
  }
}
