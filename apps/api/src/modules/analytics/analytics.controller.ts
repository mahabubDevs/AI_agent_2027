import { Controller, Get, Query } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';

export const daysParam = (value: unknown) => Math.min(Math.max(Math.trunc(Number(value)) || 30, 1), 365);

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analytics: AnalyticsService) {}

  @Get('today')
  today() {
    return this.analytics.today();
  }

  @Get()
  business(@Query('days') days?: string) {
    return this.analytics.business(daysParam(days));
  }
}
