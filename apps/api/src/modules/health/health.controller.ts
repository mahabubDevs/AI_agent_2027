import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';
import { Roles } from '../../common/auth/decorators';

@Controller('health')
export class HealthController {
  constructor(@InjectConnection() private readonly connection: Connection) {}

  @Get() @Roles('public')
  health() {
    if (this.connection.readyState !== 1) throw new ServiceUnavailableException();
    return { ok: true };
  }
}
