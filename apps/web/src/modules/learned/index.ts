import { GraduationCap } from 'lucide-react';
import type { ModuleRoute } from '../../shared/lib/module';
import { LearnedPage } from './LearnedPage';

export const routes: ModuleRoute[] = [{
  group: 'Knowledge', label: 'Learned answers', path: '/learned-answers', roles: ['business_admin'], page: LearnedPage, icon: GraduationCap,
  description: 'Answers the AI wrote, reused without AI cost',
}];
