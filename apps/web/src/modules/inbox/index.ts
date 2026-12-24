import { Inbox } from 'lucide-react';
import type { ModuleRoute } from '../../shared/lib/module';
import { InboxPage } from './InboxPage';

export const routes: ModuleRoute[] = [{
  group: 'Daily', label: 'Inbox', path: '/inbox', roles: ['business_admin', 'agent'], page: InboxPage, icon: Inbox,
  description: "Conversations, and the ones waiting for a person",
}];
