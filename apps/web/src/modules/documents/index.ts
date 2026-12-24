import { FileText } from 'lucide-react';
import type { ModuleRoute } from '../../shared/lib/module';
import { DocumentsPage } from './DocumentsPage';

export const routes: ModuleRoute[] = [{
  group: 'Knowledge', label: 'Documents', path: '/documents', roles: ['business_admin'], page: DocumentsPage, icon: FileText,
  description: "Policies and other text the AI may use",
}];
