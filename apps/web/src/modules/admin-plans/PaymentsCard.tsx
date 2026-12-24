import { request } from '../../shared/api/client';
import { useQuery } from '../../shared/api/useQuery';
import { date } from '../../shared/lib/format';
import { Actions, attempt, Button, Card, DataTable, Status } from '../../shared/ui';
import type { PaymentRow } from './types';

export function PaymentsCard() {
  const { data, error, reload } = useQuery<PaymentRow[]>('/admin/payments', 20_000);
  const decide = (id: string, action: 'approve' | 'reject') => attempt(request(`/admin/payments/${id}/${action}`, 'POST'), reload);
  return (
    <Card title="Payment requests">
      {!data ? <Status error={error} /> : (
        <DataTable rows={data} columns={[
          ['Date', (r) => date(r.createdAt)], ['Business', (r) => r.business ?? '—'], ['Plan', (r) => r.plan ?? '—'],
          ['Method', (r) => r.method], ['Reference', (r) => r.reference], ['Status', (r) => r.status],
          ['', (r) => r.status === 'pending' && (
            <Actions>
              <Button variant="primary" onClick={() => confirm('Payment received? This activates the plan.') && decide(r._id, 'approve')}>Approve</Button>
              <Button variant="danger" onClick={() => decide(r._id, 'reject')}>Reject</Button>
            </Actions>
          )],
        ]} />
      )}
    </Card>
  );
}
