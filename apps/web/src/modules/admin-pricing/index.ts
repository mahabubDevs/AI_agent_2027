import { Coins } from 'lucide-react';
import type { ModuleRoute } from '../../shared/lib/module';
import { PricingPage } from './PricingPage';

export const routes: ModuleRoute[] = [{
  group: 'Platform', label: 'Model prices', path: '/prices', roles: ['super_admin'], page: PricingPage, icon: Coins,
  description: "Listed prices behind cost estimates",
}];
