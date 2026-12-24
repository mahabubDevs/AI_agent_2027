import { Settings } from 'lucide-react';
import type { ModuleRoute } from '../../shared/lib/module';
import { SettingsPage } from './SettingsPage';

export const routes: ModuleRoute[] = [{
  group: 'Account', label: 'Settings', path: '/settings', roles: ['business_admin'], page: SettingsPage, icon: Settings,
  description: "Profile, password, data and activity log",
}];
