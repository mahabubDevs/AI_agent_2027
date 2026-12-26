import { MessageCircleReply } from 'lucide-react';
import type { ModuleRoute } from '../../shared/lib/module';
import { AutoReplyPage } from './AutoReplyPage';

export const routes: ModuleRoute[] = [{
  group: 'Setup', label: 'Auto reply', path: '/auto-reply', roles: ['business_admin'], page: AutoReplyPage, icon: MessageCircleReply,
  description: 'Choose where the AI answers for you',
}];
