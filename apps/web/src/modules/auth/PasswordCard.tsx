import { session } from '../../shared/api/session';
import { Card, Form } from '../../shared/ui';
import { authApi } from './api';

export function PasswordCard() {
  return (
    <Card title="Change password">
      <Form submit="Change password"
        fields={[
          { name: 'currentPassword', label: 'Current password', type: 'password', autoComplete: 'current-password' },
          { name: 'newPassword', label: 'New password (10+ characters)', type: 'password' },
        ]}
        onSubmit={async (values) => session.renew((await authApi.changePassword(values)).token)} />
    </Card>
  );
}
