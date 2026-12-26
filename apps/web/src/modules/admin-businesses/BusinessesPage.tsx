import { useState } from 'react';
import { useQuery } from '../../shared/api/useQuery';
import { date } from '../../shared/lib/format';
import { Actions, attempt, Badge, Button, Card, DataTable, Status } from '../../shared/ui';
import { businessesApi } from './api';
import { BusinessDetail } from './BusinessDetail';
import type { Business } from './types';
import { ValidUntilCard } from './ValidUntilCard';

export function BusinessesPage() {
  const { data, error, reload } = useQuery<Business[]>('/admin/businesses', 30_000);
  const plans = useQuery<{ _id: string; name: string }[]>('/admin/plans');
  const [open, setOpen] = useState<Business | null>(null);
  const [dating, setDating] = useState<Business | null>(null);
  if (!data) return <Status error={error} />;

  const askAccess = (business: Business) => {
    const reason = prompt(`Why do you need to see ${business.name}'s private content?`)?.trim();
    if (reason) attempt(businessesApi.requestAccess(business._id, reason), () => alert('Sent. The business must approve it.'));
  };

  return (
    <>
      {dating && <ValidUntilCard key={dating._id} business={dating} onDone={reload} onClose={() => setDating(null)} />}
      <Card>
        <DataTable rows={data} columns={[
          ['Business', (b) => <>{b.name}<br /><small>{b.industry || '—'} · {date(b.createdAt)}</small></>],
          ['AI', (b) => (b.provider ? `${b.provider} / ${b.model}` : '—')],
          ['Channels', (b) => b.channels],
          ['Account', (b) => <Badge tone={b.status === 'active' ? 'good' : 'bad'}>{b.status}</Badge>],
          ['Subscription', (b) => (
            <select aria-label={`Subscription of ${b.name}`} value={b.billingStatus}
              onChange={(e) => attempt(businessesApi.update(b._id, { billingStatus: e.target.value }), reload)}>
              <option value="trial">trial</option><option value="paid">paid</option><option value="inactive">inactive</option>
            </select>
          )],
          ['Valid until', (b) => (
            <Actions>
              {b.billingStatus === 'paid' && !b.validUntil ? 'No end' : date(b.validUntil)}
              <Button onClick={() => { setDating(b); scrollTo(0, 0); }}>Change date</Button>
            </Actions>
          )],
          ['Plan', (b) => (
            <select aria-label={`Plan of ${b.name}`} value={b.planId ?? ''}
              onChange={(e) => attempt(businessesApi.update(b._id, { billingStatus: b.billingStatus, planId: e.target.value || null }), reload)}>
              <option value="">No plan</option>
              {plans.data?.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
            </select>
          )],
          ['', (b) => (
            <Actions>
              <Button onClick={() => setOpen(b)}>Usage</Button>
              <Button onClick={() => askAccess(b)}>Ask for access</Button>
              <Button variant={b.status === 'active' ? 'danger' : undefined} onClick={() => {
                const status = b.status === 'active' ? 'suspended' : 'active';
                if (confirm(`Set ${b.name} to ${status}?`)) attempt(businessesApi.update(b._id, { status }), reload);
              }}>{b.status === 'active' ? 'Suspend' : 'Activate'}</Button>
            </Actions>
          )],
        ]} />
      </Card>
      {open && <BusinessDetail key={open._id} id={open._id} name={open.name} onClose={() => setOpen(null)} />}
    </>
  );
}
