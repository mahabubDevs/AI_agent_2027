import { request } from '../../shared/api/client';
import { useQuery } from '../../shared/api/useQuery';
import { dateTime } from '../../shared/lib/format';
import { Actions, attempt, Button, Card, DataTable, Muted, Status } from '../../shared/ui';
import type { AccessRequest } from './types';

export function AccessPage() {
  const { data, error, reload } = useQuery<AccessRequest[]>('/access-requests', 15_000);
  if (!data) return <Status error={error} />;
  const act = (id: string, action: string, body?: unknown) => attempt(request(`/access-requests/${id}/${action}`, 'POST', body), reload);
  return (
    <Card>
      <Muted>The platform team cannot read your conversations or documents unless you approve it here. Every view is logged.</Muted>
      <DataTable rows={data} empty="No one has asked for access." columns={[
        ['Asked', (r) => dateTime(r.createdAt)], ['Reason', (r) => r.reason], ['Status', (r) => r.status],
        ['Expires', (r) => (r.expiresAt ? dateTime(r.expiresAt) : '—')],
        ['', (r) => (
          <Actions>
            {r.status === 'pending' && <>
              <Button onClick={() => act(r._id, 'approve', { hours: 1 })}>Approve 1 hour</Button>
              <Button onClick={() => act(r._id, 'approve', { hours: 24 })}>Approve 24 hours</Button>
              <Button variant="danger" onClick={() => act(r._id, 'deny')}>Deny</Button>
            </>}
            {r.status === 'approved' && <Button variant="danger" onClick={() => act(r._id, 'revoke')}>Revoke</Button>}
          </Actions>
        )],
      ]} />
    </Card>
  );
}
