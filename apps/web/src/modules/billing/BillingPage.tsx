import { request } from '../../shared/api/client';
import { useQuery } from '../../shared/api/useQuery';
import { date } from '../../shared/lib/format';
import { attempt, Button, Card, DataTable, Form, Muted, Status, Tiles } from '../../shared/ui';
import type { BillingOverview } from './types';

const limit = (n: number) => (n ? n.toLocaleString() : 'No limit');

export function BillingPage() {
  const { data, error, reload } = useQuery<BillingOverview>('/billing', 30_000);
  if (!data) return <Status error={error} />;
  return (
    <>
      <Tiles items={[
        ['Status', data.status], ['Plan', data.plan?.name ?? 'None'], ['Replies this month', data.repliesThisMonth],
        ['Valid until', data.status === 'paid' && !data.validUntil ? 'No end' : date(data.validUntil)],
      ]} />
      {!data.active && <Card><Muted>Automatic replies are stopped until the subscription is active.</Muted></Card>}
      <Card title="Plans">
        <Muted>Plans cover use of this platform only. Your AI provider bills model use separately.</Muted>
        <DataTable rows={data.plans} empty="No plans are published yet." columns={[
          ['Plan', (p) => p.name], ['Per month', (p) => `${p.priceMonthly} ${p.currency}`],
          ['Channels', (p) => limit(p.maxChannels)], ['Replies per month', (p) => limit(p.maxRepliesPerMonth)],
        ]} />
      </Card>
      {data.plans.length > 0 && (
        <Card title="Subscribe">
          <Muted>Pay using your agreed method, then send the reference. The platform team approves it.</Muted>
          <Form submit="Send for approval"
            fields={[
              { name: 'planId', label: 'Plan', type: 'select', options: data.plans.map((p) => ({ value: p._id, label: p.name })) },
              { name: 'method', label: 'Payment method (for example bKash or bank)' },
              { name: 'reference', label: 'Transaction reference' },
            ]}
            onSubmit={async (values) => { await request('/billing/request', 'POST', values); reload(); return 'Sent for approval'; }} />
        </Card>
      )}
      <Card title="Payments">
        <DataTable rows={data.requests} columns={[
          ['Date', (r) => date(r.createdAt)], ['Method', (r) => r.method], ['Reference', (r) => r.reference], ['Status', (r) => r.status],
        ]} />
      </Card>
      {data.status === 'paid' && (
        <Button variant="danger" onClick={() => confirm('Cancel the subscription? Automatic replies will stop.') && attempt(request('/billing/cancel', 'POST'), reload)}>
          Cancel subscription
        </Button>
      )}
    </>
  );
}
