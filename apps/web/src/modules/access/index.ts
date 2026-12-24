import { ShieldCheck } from 'lucide-react';
import type { ModuleRoute } from '../../shared/lib/module';
import { AccessPage } from './AccessPage';

export const routes: ModuleRoute[] = [{
  group: 'Account', label: 'Access requests', path: '/access', roles: ['business_admin'], page: AccessPage, icon: ShieldCheck,
  description: "Who may see your private content",
}];
