import { Controller, Get, HttpCode, Param, Post } from '@nestjs/common';
import { ObjectIdPipe } from '../../common/validation/zod.pipe';
import { AlertsService } from './alerts.service';

@Controller('alerts')
export class AlertsController {
  constructor(private readonly alerts: AlertsService) {}

  @Get()
  list() {
    return this.alerts.open();
  }

  @Post(':id/resolve') @HttpCode(204)
  resolve(@Param('id', ObjectIdPipe) id: string) {
    return this.alerts.resolve(id);
  }
}
