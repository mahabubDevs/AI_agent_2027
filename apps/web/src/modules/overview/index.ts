import { LayoutDashboard } from 'lucide-react';
import type { ModuleRoute } from '../../shared/lib/module';
import { OverviewPage } from './OverviewPage';

export const routes: ModuleRoute[] = [{
  group: 'Daily', label: 'Overview', path: '/', roles: ['business_admin'], page: OverviewPage, icon: LayoutDashboard,
  description: "What is happening with your replies today",
}];
