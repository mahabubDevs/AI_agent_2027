import { useState } from 'react';
import { useQuery } from '../../shared/api/useQuery';
import { dateTime } from '../../shared/lib/format';
import { Button, Card, DataTable, Status } from '../../shared/ui';
import { PrivateViewer } from './PrivateViewer';
import type { AdminAccess } from './types';

export function AdminAccessPage() {
  const { data, error } = useQuery<AdminAccess[]>('/admin/access', 15_000);
  const [open, setOpen] = useState('');
  if (!data) return <Status error={error} />;
  return (
    <>
      <Card>
        <DataTable rows={data} empty="Ask for access from the Businesses page." columns={[
          ['Business', (r) => r.business ?? '—'], ['Reason', (r) => r.reason], ['Status', (r) => r.status],
          ['Expires', (r) => (r.expiresAt ? dateTime(r.expiresAt) : '—')],
          ['', (r) => r.open && <Button onClick={() => setOpen(r._id)}>View</Button>],
        ]} />
      </Card>
      {open && <PrivateViewer key={open} requestId={open} />}
    </>
  );
}
