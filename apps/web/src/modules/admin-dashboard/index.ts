import { LayoutDashboard } from 'lucide-react';
import type { ModuleRoute } from '../../shared/lib/module';
import { DashboardPage } from './DashboardPage';

export const routes: ModuleRoute[] = [{
  group: 'Platform', label: 'Dashboard', path: '/', roles: ['super_admin'], page: DashboardPage, icon: LayoutDashboard,
  description: "The whole platform at a glance",
}];
