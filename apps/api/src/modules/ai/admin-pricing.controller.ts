import { Body, Controller, Get, Put } from '@nestjs/common';
import { z } from 'zod';
import { Roles } from '../../common/auth/decorators';
import { Zod } from '../../common/validation/zod.pipe';
import { priceDto } from './ai.dto';
import { AiService } from './ai.service';

@Controller('admin/model-prices')
@Roles('super_admin')
export class AdminPricingController {
  constructor(private readonly ai: AiService) {}

  @Get()
  list() {
    return this.ai.listPrices();
  }

  @Put()
  save(@Body(new Zod(priceDto)) body: z.infer<typeof priceDto>) {
    return this.ai.savePrice(body);
  }
}
