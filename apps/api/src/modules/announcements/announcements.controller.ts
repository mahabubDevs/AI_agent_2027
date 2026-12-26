import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { z } from 'zod';
import { ObjectIdPipe, Zod } from '../../common/validation/zod.pipe';
import type { AnnouncementKind } from './announcement.schema';
import { announcementDto, kindDto } from './announcements.dto';
import { AnnouncementsService } from './announcements.service';

const Kind = () => Param('kind', new Zod(kindDto));

@Controller('announcements/:kind')
export class AnnouncementsController {
  constructor(private readonly announcements: AnnouncementsService) {}

  @Get()
  list(@Kind() kind: AnnouncementKind) {
    return this.announcements.list(kind);
  }

  @Post()
  create(@Kind() kind: AnnouncementKind, @Body(new Zod(announcementDto)) body: z.infer<typeof announcementDto>) {
    return this.announcements.create(kind, body);
  }

  @Put(':id')
  update(@Kind() kind: AnnouncementKind, @Param('id', ObjectIdPipe) id: string, @Body(new Zod(announcementDto)) body: z.infer<typeof announcementDto>) {
    return this.announcements.update(kind, id, body);
  }

  @Delete(':id')
  remove(@Kind() kind: AnnouncementKind, @Param('id', ObjectIdPipe) id: string) {
    return this.announcements.remove(kind, id);
  }
}
