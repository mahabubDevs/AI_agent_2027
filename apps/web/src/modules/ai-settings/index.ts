import { Sparkles } from 'lucide-react';
import type { ModuleRoute } from '../../shared/lib/module';
import { AiSettingsPage } from './AiSettingsPage';

export const routes: ModuleRoute[] = [{
  group: 'Setup', label: 'AI settings', path: '/ai-settings', roles: ['business_admin'], page: AiSettingsPage, icon: Sparkles,
  description: "Your own AI provider, model and key",
}];
