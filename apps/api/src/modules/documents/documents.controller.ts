import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { z } from 'zod';
import { ObjectIdPipe, Zod } from '../../common/validation/zod.pipe';
import { documentDto } from './documents.dto';
import { DocumentsService } from './documents.service';

@Controller('documents')
export class DocumentsController {
  constructor(private readonly documents: DocumentsService) {}

  @Get()
  list() {
    return this.documents.list();
  }

  @Post()
  create(@Body(new Zod(documentDto)) body: z.infer<typeof documentDto>) {
    return this.documents.create(body);
  }

  @Put(':id')
  update(@Param('id', ObjectIdPipe) id: string, @Body(new Zod(documentDto)) body: z.infer<typeof documentDto>) {
    return this.documents.update(id, body);
  }

  @Delete(':id')
  remove(@Param('id', ObjectIdPipe) id: string) {
    return this.documents.remove(id);
  }
}
