import { Plug } from 'lucide-react';
import type { ModuleRoute } from '../../shared/lib/module';
import { AdminMetaAppPage } from './AdminMetaAppPage';

export const routes: ModuleRoute[] = [{
  group: 'Platform', label: 'Facebook app', path: '/facebook-app', roles: ['super_admin'], page: AdminMetaAppPage, icon: Plug,
  description: 'The Meta app behind "Connect with Facebook"',
}];
