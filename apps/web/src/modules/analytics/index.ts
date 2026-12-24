import { ChartColumn } from 'lucide-react';
import type { ModuleRoute } from '../../shared/lib/module';
import { AnalyticsPage } from './AnalyticsPage';

export const routes: ModuleRoute[] = [{
  group: 'Daily', label: 'Analytics', path: '/analytics', roles: ['business_admin'], page: AnalyticsPage, icon: ChartColumn,
  description: "Volume, AI usage, cost and customer interest",
}];
