import { list } from '../../shared/lib/format';
import { useState } from 'react';
import { request } from '../../shared/api/client';
import { useQuery } from '../../shared/api/useQuery';
import { Button, Card, DataTable, Form, Status, Values } from '../../shared/ui';
import type { Plan } from '../billing/types';
import { PaymentsCard } from './PaymentsCard';

const toBody = (v: Values) => ({
  name: v.name, priceMonthly: Number(v.priceMonthly), currency: v.currency, maxChannels: Number(v.maxChannels),
  maxRepliesPerMonth: Number(v.maxRepliesPerMonth), allowedProviders: list(v.allowedProviders), allowedModels: list(v.allowedModels),
  active: !!v.active,
});

export function PlansPage() {
  const { data, error, reload } = useQuery<Plan[]>('/admin/plans');
  const [editing, setEditing] = useState<Plan | null>(null);
  const [version, setVersion] = useState(0);
  return (
    <>
      <Card title={editing ? 'Edit plan' : 'Add a plan'}>
        <Form key={`${editing?._id ?? 'new'}-${version}`} submit={editing ? 'Save plan' : 'Add plan'}
          initial={editing
            ? { ...editing, allowedProviders: editing.allowedProviders.join(', '), allowedModels: editing.allowedModels.join(', ') }
            : { currency: 'BDT', maxChannels: 0, maxRepliesPerMonth: 0, active: true }}
          fields={[
            { name: 'name', label: 'Name' }, { name: 'priceMonthly', label: 'Price per month', type: 'number' },
            { name: 'currency', label: 'Currency' }, { name: 'maxChannels', label: 'Channel limit (0 = none)', type: 'number' },
            { name: 'maxRepliesPerMonth', label: 'Replies per month (0 = none)', type: 'number' },
            { name: 'allowedProviders', label: 'Allowed providers, comma separated (empty = any)', optional: true },
            { name: 'allowedModels', label: 'Allowed models, comma separated (empty = any)', optional: true },
            { name: 'active', label: 'Offered to businesses', type: 'checkbox' },
          ]}
          onSubmit={async (v) => {
            await request(editing ? `/admin/plans/${editing._id}` : '/admin/plans', editing ? 'PUT' : 'POST', toBody(v));
            setEditing(null);
            setVersion(version + 1);
            reload();
          }} />
        {editing && <Button onClick={() => setEditing(null)}>Cancel editing</Button>}
      </Card>
      <Card title="Plans">
        {!data ? <Status error={error} /> : (
          <DataTable rows={data} columns={[
            ['Name', (p) => p.name], ['Per month', (p) => `${p.priceMonthly} ${p.currency}`], ['Channels', (p) => p.maxChannels || '—'],
            ['Replies', (p) => p.maxRepliesPerMonth || '—'], ['Offered', (p) => (p.active ? 'Yes' : 'No')],
            ['', (p) => <Button onClick={() => setEditing(p)}>Edit</Button>],
          ]} />
        )}
      </Card>
      <PaymentsCard />
    </>
  );
}
