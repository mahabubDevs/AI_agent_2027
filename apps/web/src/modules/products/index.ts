import { Package } from 'lucide-react';
import type { ModuleRoute } from '../../shared/lib/module';
import { ProductsPage } from './ProductsPage';

export const routes: ModuleRoute[] = [{
  group: 'Knowledge', label: 'Products', path: '/products', roles: ['business_admin'], page: ProductsPage, icon: Package,
  description: "Prices and availability used in replies",
}];
