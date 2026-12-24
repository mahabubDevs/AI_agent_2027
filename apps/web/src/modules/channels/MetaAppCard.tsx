import { useState } from 'react';
import { request } from '../../shared/api/client';
import { useQuery } from '../../shared/api/useQuery';
import { Badge, Card, CopyValue, Form, Muted, Status } from '../../shared/ui';
import styles from './meta.module.css';
import { publicAddress } from './publicAddress';
import type { MetaAppView } from './types';

export function MetaAppCard() {
  const { data, error, reload } = useQuery<MetaAppView>('/meta-app');
  const [address, setAddress] = useState(publicAddress.get);
  if (!data) return <Card><Status error={error} /></Card>;
  const base = address.trim().replace(/\/+$/, '') || 'https://your-public-address';
  return (
    <Card title="1. Your Meta app">
      <Muted>
        App Secret: <Badge tone={data.hasSecret ? 'good' : 'bad'}>{data.hasSecret ? 'Saved' : 'Not saved'}</Badge>{' '}
        Find it in your Meta app under App settings → Basic. It is stored encrypted and never shown again.
      </Muted>
      <Form clearOnSave submit={data.hasSecret ? 'Replace secret' : 'Save secret'}
        fields={[{ name: 'appSecret', label: data.hasSecret ? 'New App Secret (only to replace the saved one)' : 'App Secret', type: 'password' }]}
        onSubmit={async (values) => {
          await request('/meta-app', 'PUT', { appSecret: values.appSecret });
          reload();
        }} />
      {!publicAddress.deployed && <label className={styles.address}>
        Public address of this server (your tunnel or domain)
        <input type="url" value={address} placeholder="https://example.trycloudflare.com"
          onChange={(e) => { setAddress(e.target.value); publicAddress.set(e.target.value); }} />
      </label>}
      <Muted>Once a Page is connected, press "Set up webhook" next to it below. Or paste these two into your Meta app yourself, then subscribe to messages and feed.</Muted>
      <CopyValue label="Callback URL" value={`${base}${data.webhookPath}`} />
      <CopyValue label="Verify token" value={data.verifyToken} />
    </Card>
  );
}
