import { session } from '../../shared/api/session';
import { attempt, Button, Card, Form, Muted } from '../../shared/ui';
import { settingsApi } from './api';

export function DataCard() {
  return (
    <Card title="Your data">
      <Button onClick={() => attempt(settingsApi.download())}>Download all data</Button>
      <Muted>Deleting removes the business and all its data permanently. Download a copy first.</Muted>
      <Form submit="Delete business permanently"
        fields={[{ name: 'password', label: 'Your password', type: 'password' }]}
        onSubmit={async (values) => {
          if (!confirm('This cannot be undone. Delete everything?')) return 'Nothing was deleted';
          await settingsApi.deleteBusiness(values.password);
          session.end();
        }} />
    </Card>
  );
}
