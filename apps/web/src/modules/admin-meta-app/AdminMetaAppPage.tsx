import { request } from '../../shared/api/client';
import { useQuery } from '../../shared/api/useQuery';
import { Badge, Card, CopyValue, Form, Muted, Status } from '../../shared/ui';
import type { PlatformAppView } from './types';

export function AdminMetaAppPage() {
  const { data, error, reload } = useQuery<PlatformAppView>('/admin/meta-app');
  if (!data) return <Card><Status error={error} /></Card>;
  return (
    <>
      <Card title="1. Add these two in your Meta app">
        {data.redirectUri ? (
          <>
            <Muted>App settings → Basic → App domains. Paste this, press Enter and save.</Muted>
            <CopyValue label="App domain" value={new URL(data.redirectUri).hostname} />
            <Muted>Facebook Login → Settings → Valid OAuth Redirect URIs. Paste this, press Enter and save.</Muted>
            <CopyValue label="Redirect address" value={data.redirectUri} />
          </>
        ) : <p>PUBLIC_URL is not set on the server.</p>}
      </Card>
      <Card title="2. Your Meta app">
        <Muted>
          Status: <Badge tone={data.hasSecret ? 'good' : 'bad'}>{data.hasSecret ? `Ready: ${data.name}` : 'Not set'}</Badge>{' '}
          App ID and App Secret are in your Meta app under App settings → Basic. The secret is stored encrypted and never shown again.
        </Muted>
        <Form key={String(data.hasSecret)} submit="Save and set up" initial={{ appId: data.appId ?? '', configId: data.configId ?? '' }}
          fields={[
            { name: 'appId', label: 'App ID', placeholder: 'Example: 123456789012345', hint: 'Numbers only' },
            { name: 'appSecret', label: data.hasSecret ? 'New App Secret (leave empty to keep)' : 'App Secret', type: 'password', optional: data.hasSecret },
            { name: 'configId', label: 'Login configuration ID (optional)', optional: true, hint: 'Only if your app uses "Facebook Login for Business"' },
          ]}
          onSubmit={async (v) => {
            const { warning } = await request<{ warning?: string }>('/admin/meta-app', 'PUT', {
              appId: v.appId, appSecret: v.appSecret || undefined, configId: v.configId || null,
            });
            reload();
            return warning ?? 'Saved. Businesses can now use "Connect with Facebook".';
          }} />
      </Card>
    </>
  );
}
