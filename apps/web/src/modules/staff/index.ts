import { Users } from 'lucide-react';
import type { ModuleRoute } from '../../shared/lib/module';
import { StaffPage } from './StaffPage';

export const routes: ModuleRoute[] = [{
  group: 'Account', label: 'Support agents', path: '/staff', roles: ['business_admin'], page: StaffPage, icon: Users,
  description: "People who can take over conversations",
}];
