import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '../../shared/api/useQuery';
import { Button, Card, Form, Muted, Status } from '../../shared/ui';
import { channelsApi } from './api';
import { COMMENT_MODES } from './commentModes';
import styles from './meta.module.css';
import type { LoginChoices } from './types';

function ChoosePage({ loginId, onDone, onClose }: { loginId: string; onDone: () => void; onClose: () => void }) {
  const { data, error } = useQuery<LoginChoices>(`/facebook/logins/${loginId}`);
  if (!data) return <Status error={error} />;
  if (data.error) return <><p role="alert">{data.error}</p><Button onClick={onClose}>Close</Button></>;
  return (
    <Form submit="Connect this Page" initial={{ pageId: data.pages[0].id, commentMode: 'public' }}
      fields={[
        { name: 'pageId', label: 'Your Page', type: 'select', options: data.pages.map((p) => ({ value: p.id, label: p.name })) },
        { name: 'commentMode', label: 'Comment replies', type: 'select', options: COMMENT_MODES },
      ]}
      onSubmit={async (values) => {
        const { warning } = await channelsApi.connectFromLogin(loginId, values);
        onDone();
        return warning ?? 'Connected. Customers will now get automatic replies.';
      }} />
  );
}

export function FacebookConnectCard({ onDone }: { onDone: () => void }) {
  const [params, setParams] = useSearchParams();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const login = params.get('facebook');
  async function start() {
    setBusy(true);
    setNote('');
    try {
      location.assign((await channelsApi.startLogin()).url);
    } catch (e) {
      setNote((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <Card title="Connect your Facebook Page">
      <Muted>Sign in at Facebook, tick your Page and press Continue. You do not need to copy any token.</Muted>
      <button type="button" className={styles.facebook} disabled={busy} onClick={start}>{busy ? 'Opening Facebook…' : 'Connect with Facebook'}</button>
      {note && <p role="alert">{note}</p>}
      {login === 'failed' && <p role="alert">The Facebook login could not be completed. Please try again in this same browser.</p>}
      {login === 'setup' && (
        <p role="alert">
          Facebook refused the platform's Meta app: its App domains or redirect address are not set. Nothing is wrong with your account.
          The platform admin must fix this under Super Admin → Facebook app.
        </p>
      )}
      {login && login !== 'failed' && login !== 'setup' && <ChoosePage key={login} loginId={login} onDone={onDone} onClose={() => setParams({}, { replace: true })} />}
    </Card>
  );
}
