import { Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { Roles } from '../../common/auth/decorators';
import { ObjectIdPipe } from '../../common/validation/zod.pipe';
import { daysParam } from './analytics.controller';
import { AnalyticsService } from './analytics.service';
import { StatsService } from './stats.service';

@Controller('admin/analytics')
@Roles('super_admin')
export class AdminAnalyticsController {
  constructor(private readonly analytics: AnalyticsService, private readonly stats: StatsService) {}

  @Get()
  platform() {
    return this.analytics.platformDashboard();
  }

  @Post('refresh') @HttpCode(204)
  refresh() {
    return this.stats.refresh();
  }

  @Get('businesses/:id')
  business(@Param('id', ObjectIdPipe) id: string, @Query('days') days?: string) {
    return this.analytics.businessForAdmin(id, daysParam(days));
  }
}
