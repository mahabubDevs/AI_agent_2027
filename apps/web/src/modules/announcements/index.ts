import { BadgePercent, Megaphone } from 'lucide-react';
import type { ModuleRoute } from '../../shared/lib/module';
import { OffersPage, UpdatesPage } from './pages';

export const routes: ModuleRoute[] = [
  { group: 'Knowledge', label: 'Offers', path: '/offers', roles: ['business_admin'], page: OffersPage, icon: BadgePercent,
    description: 'Offers the AI tells customers about while they run' },
  { group: 'Knowledge', label: 'Company updates', path: '/company-updates', roles: ['business_admin'], page: UpdatesPage, icon: Megaphone,
    description: 'News and changes. The AI follows these before older information' },
];
