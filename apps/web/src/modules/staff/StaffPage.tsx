import { request } from '../../shared/api/client';
import { useQuery } from '../../shared/api/useQuery';
import { attempt, Button, Card, DataTable, Form, Status } from '../../shared/ui';
import type { Member } from './types';

export function StaffPage() {
  const { data, error, reload } = useQuery<Member[]>('/staff');
  return (
    <>
      <Card title="Add a support agent">
        <Form clearOnSave submit="Add agent"
          fields={[{ name: 'email', label: 'Email', type: 'email' }, { name: 'password', label: 'Password (10+ characters)', type: 'password' }]}
          onSubmit={async (values) => { await request('/staff', 'POST', values); reload(); }} />
      </Card>
      <Card>
        {!data ? <Status error={error} /> : (
          <DataTable rows={data} columns={[
            ['Email', (m) => m.email], ['Role', (m) => m.role],
            ['', (m) => m.role === 'agent' && (
              <Button onClick={() => attempt(request(`/staff/${m._id}`, 'PATCH', { active: !m.active }), reload)}>
                {m.active ? 'Disable' : 'Enable'}
              </Button>
            )],
          ]} />
        )}
      </Card>
    </>
  );
}
