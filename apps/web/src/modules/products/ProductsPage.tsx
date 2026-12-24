import { optionalNumber } from '../../shared/lib/format';
import { Badge, Catalogue } from '../../shared/ui';
import type { Product } from './types';

export function ProductsPage() {
  return (
    <Catalogue<Product> path="/products" noun="product" initial={{ currency: 'BDT', available: true }}
      fields={[
        { name: 'name', label: 'Name' }, { name: 'price', label: 'Price', type: 'number', optional: true },
        { name: 'currency', label: 'Currency' }, { name: 'description', label: 'Description', type: 'textarea', optional: true },
        { name: 'available', label: 'Available', type: 'checkbox' },
      ]}
      toBody={(v) => ({ name: v.name, description: v.description ?? '', currency: v.currency, available: !!v.available, price: optionalNumber(v.price) })}
      columns={[
        ['Name', (p) => p.name],
        ['Price', (p) => (p.price === null ? '—' : `${p.price} ${p.currency}`)],
        ['Stock', (p) => <Badge tone={p.available ? 'good' : 'bad'}>{p.available ? 'Available' : 'Not available'}</Badge>],
      ]} />
  );
}
