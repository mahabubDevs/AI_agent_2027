import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser } from '../../common/auth/decorators';
import { AuthUser } from '../../common/auth/roles';
import { email, ObjectIdPipe, password, Zod } from '../../common/validation/zod.pipe';
import { AuditService } from '../audit/audit.service';
import { StaffService } from './staff.service';

const staffDto = z.object({ email, password });
const activeDto = z.object({ active: z.boolean() });

@Controller('staff')
export class StaffController {
  constructor(private readonly staff: StaffService, private readonly audit: AuditService) {}

  @Get()
  list() {
    return this.staff.list();
  }

  @Post()
  async add(@CurrentUser() user: AuthUser, @Body(new Zod(staffDto)) body: z.infer<typeof staffDto>) {
    await this.staff.add(body.email, body.password);
    await this.audit.record(user, 'staff.added');
  }

  @Patch(':id')
  async setActive(@CurrentUser() user: AuthUser, @Param('id', ObjectIdPipe) id: string,
    @Body(new Zod(activeDto)) body: z.infer<typeof activeDto>) {
    await this.staff.setActive(id, body.active);
    await this.audit.record(user, 'staff.updated', { id, active: body.active });
  }
}
