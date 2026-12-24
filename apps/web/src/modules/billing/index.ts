import { CreditCard } from 'lucide-react';
import type { ModuleRoute } from '../../shared/lib/module';
import { BillingPage } from './BillingPage';

export const routes: ModuleRoute[] = [{
  group: 'Setup', label: 'Subscription', path: '/billing', roles: ['business_admin'], page: BillingPage, icon: CreditCard,
  description: "Your plan and payments",
}];
