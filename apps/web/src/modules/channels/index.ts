import { Share2 } from 'lucide-react';
import type { ModuleRoute } from '../../shared/lib/module';
import { ChannelsPage } from './ChannelsPage';

export const routes: ModuleRoute[] = [{
  group: 'Setup', label: 'Channels', path: '/channels', roles: ['business_admin'], page: ChannelsPage, icon: Share2,
  description: "Facebook Pages and WhatsApp numbers",
}];
