import { Body, Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { z } from 'zod';
import { ObjectIdPipe, text, Zod } from '../../common/validation/zod.pipe';
import { LearnedService } from './learned.service';

const approveDto = z.object({ question: text(500), answer: text(2000) });

@Controller('learned-answers')
export class LearnedController {
  constructor(private readonly learned: LearnedService) {}

  @Get()
  list() {
    return this.learned.list();
  }

  @Post(':id/approve') @HttpCode(204)
  approve(@Param('id', ObjectIdPipe) id: string, @Body(new Zod(approveDto)) body: z.infer<typeof approveDto>) {
    return this.learned.approve(id, body);
  }

  @Post(':id/block') @HttpCode(204)
  block(@Param('id', ObjectIdPipe) id: string) {
    return this.learned.block(id);
  }
}
