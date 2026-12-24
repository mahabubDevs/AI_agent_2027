import { Building2 } from 'lucide-react';
import type { ModuleRoute } from '../../shared/lib/module';
import { BusinessesPage } from './BusinessesPage';

export const routes: ModuleRoute[] = [{
  group: 'Platform', label: 'Businesses', path: '/businesses', roles: ['super_admin'], page: BusinessesPage, icon: Building2,
  description: "Accounts, subscriptions and usage",
}];
