import { History } from 'lucide-react';
import type { ModuleRoute } from '../../shared/lib/module';
import { HistoryPage } from './HistoryPage';

export const routes: ModuleRoute[] = [{
  group: 'Daily', label: 'Reply history', path: '/history', roles: ['business_admin'], page: HistoryPage, icon: History,
  description: "What was answered automatically",
}];
