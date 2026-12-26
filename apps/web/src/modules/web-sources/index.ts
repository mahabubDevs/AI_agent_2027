import { Globe } from 'lucide-react';
import type { ModuleRoute } from '../../shared/lib/module';
import { WebSourcesPage } from './WebSourcesPage';

export const routes: ModuleRoute[] = [{
  group: 'Knowledge', label: 'Website and Page', path: '/website', roles: ['business_admin'], page: WebSourcesPage, icon: Globe,
  description: 'The last place the AI looks when nothing else has the answer',
}];
