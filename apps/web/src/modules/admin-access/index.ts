import { LockKeyhole } from 'lucide-react';
import type { ModuleRoute } from '../../shared/lib/module';
import { AdminAccessPage } from './AdminAccessPage';

export const routes: ModuleRoute[] = [{
  group: 'Platform', label: 'Private access', path: '/private-access', roles: ['super_admin'], page: AdminAccessPage, icon: LockKeyhole,
  description: "Content a business has let you see",
}];
