import { CreditCard } from 'lucide-react';
import type { ModuleRoute } from '../../shared/lib/module';
import { PlansPage } from './PlansPage';

export const routes: ModuleRoute[] = [{
  group: 'Platform', label: 'Plans and payments', path: '/plans', roles: ['super_admin'], page: PlansPage, icon: CreditCard,
  description: "Plan limits and payment approvals",
}];
