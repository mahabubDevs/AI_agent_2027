import { useQuery } from '../../shared/api/useQuery';
import { dateTime } from '../../shared/lib/format';
import { Card, DataTable, Form, Status } from '../../shared/ui';
import { PasswordCard } from '../auth';
import { settingsApi } from './api';
import { DataCard } from './DataCard';
import type { AuditEntry, Profile } from './types';

export function SettingsPage() {
  const profile = useQuery<Profile>('/business/profile');
  const log = useQuery<AuditEntry[]>('/audit');
  if (!profile.data) return <Status error={profile.error} />;
  return (
    <>
      <Card title="Business profile">
        <Form submit="Save" initial={profile.data}
          fields={[
            { name: 'name', label: 'Business name' },
            { name: 'industry', label: 'Industry', optional: true },
            { name: 'handoverMessage', label: 'Message sent when a person takes over', type: 'textarea' },
            { name: 'retentionDays', label: 'Delete conversations after this many days (0 keeps them)', type: 'number' },
          ]}
          onSubmit={(v) => settingsApi.saveProfile({
            name: v.name, industry: v.industry ?? '', handoverMessage: v.handoverMessage, retentionDays: Number(v.retentionDays),
          })} />
      </Card>
      <PasswordCard />
      <DataCard />
      <Card title="Audit log">
        <DataTable rows={log.data ?? []} columns={[
          ['Time', (r) => dateTime(r.createdAt)], ['Action', (r) => r.action], ['By', (r) => r.actorRole],
        ]} />
      </Card>
    </>
  );
}
