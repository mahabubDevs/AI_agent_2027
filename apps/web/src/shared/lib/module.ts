import type { LucideIcon } from 'lucide-react';
import type { ComponentType } from 'react';

export type Role = 'super_admin' | 'business_admin' | 'agent';

export interface ModuleRoute {
  path: string;
  label: string;
  description: string;
  icon: LucideIcon;
  group: string;
  roles: Role[];
  page: ComponentType;
}
