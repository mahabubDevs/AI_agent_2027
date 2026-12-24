import { CircleQuestionMark } from 'lucide-react';
import type { ModuleRoute } from '../../shared/lib/module';
import { FaqsPage } from './FaqsPage';

export const routes: ModuleRoute[] = [{
  group: 'Knowledge', label: 'FAQs', path: '/faqs', roles: ['business_admin'], page: FaqsPage, icon: CircleQuestionMark,
  description: "Fixed answers that need no AI call",
}];
