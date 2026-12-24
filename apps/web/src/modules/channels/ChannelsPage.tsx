import { useState } from 'react';
import { useQuery } from '../../shared/api/useQuery';
import { Actions, attempt, Badge, Button, Card, DataTable, Form, Status } from '../../shared/ui';
import { channelsApi } from './api';
import { MetaAppCard } from './MetaAppCard';
import { publicAddress } from './publicAddress';
import type { Channel, CheckResult } from './types';

export function ChannelsPage() {
  const { data, error, reload } = useQuery<Channel[]>('/channels');
  const [checks, setChecks] = useState<{ name: string; results: CheckResult[] | null } | null>(null);
  const show = (c: Channel, work: Promise<CheckResult[]>) => {
    setChecks({ name: c.name, results: null });
    work.then(
      (results) => setChecks({ name: c.name, results }),
      (e: Error) => setChecks({ name: c.name, results: [{ ok: false, text: e.message }] }),
    );
  };
  return (
    <>
      <MetaAppCard />
      <Card title="2. Connect a Page or number">
        <Form clearOnSave submit="Connect" initial={{ type: 'facebook', commentMode: 'public' }}
          fields={[
            { name: 'type', label: 'Type', type: 'select', options: [{ value: 'facebook', label: 'Facebook Page' }, { value: 'whatsapp', label: 'WhatsApp number' }] },
            { name: 'externalId', label: 'Page ID or WhatsApp phone number ID', placeholder: 'Example: 123456789012345', hint: 'Numbers only. On Facebook: your Page → About → Page transparency → Page ID.' },
            { name: 'name', label: 'Name', placeholder: 'Example: Lucky Shop', hint: 'Any name you will recognise' },
            { name: 'accessToken', label: 'Access token', type: 'password', hint: 'The Page access token from your Meta app. Not your login password. It is exchanged for a long-lasting one.' },
            { name: 'commentMode', label: 'Comment replies (Facebook Page only)', type: 'select', options: [
              { value: 'public', label: 'Reply publicly under the comment' },
              { value: 'private', label: 'Reply privately by message' },
              { value: 'off', label: 'Do not reply to comments' },
            ] },
          ]}
          onSubmit={async (values) => {
            const { warning } = await channelsApi.connect(values);
            reload();
            return warning;
          }} />
      </Card>
      <Card>
        {!data ? <Status error={error} /> : (
          <DataTable rows={data} columns={[
            ['Name', (c) => c.name], ['Type', (c) => c.type], ['ID', (c) => c.externalId],
            ['Reply to messages', (c) => (
              <input type="checkbox" aria-label={`Reply to messages on ${c.name}`} checked={c.automation}
                onChange={(e) => attempt(channelsApi.update(c._id, { automation: e.target.checked }), reload)} />
            )],
            ['Comments', (c) => c.type === 'facebook' && (
              <select aria-label={`Comment replies on ${c.name}`} value={c.commentMode}
                onChange={(e) => attempt(channelsApi.update(c._id, { commentMode: e.target.value as Channel['commentMode'] }), reload)}>
                <option value="off">Off</option>
                <option value="public">Reply publicly</option>
                <option value="private">Reply privately</option>
              </select>
            )],
            ['', (c) => (
              <Actions>
                {c.type === 'facebook' && <Button onClick={() => show(c, channelsApi.check(c._id))}>Check connection</Button>}
                {c.type === 'facebook' && (
                  <Button onClick={() => show(c, channelsApi.setUpWebhook(c._id, publicAddress.get()))}>Set up webhook</Button>
                )}
                <Button variant="danger" onClick={() => confirm('Disconnect this channel?') && attempt(channelsApi.disconnect(c._id), reload)}>Disconnect</Button>
              </Actions>
            )],
          ]} />
        )}
      </Card>
      {checks && (
        <Card title={`Connection check: ${checks.name}`}>
          <div role="status">
            {!checks.results && <p>Asking Meta…</p>}
            {checks.results?.map((r) => <p key={r.text}><Badge tone={r.ok ? 'good' : 'bad'}>{r.ok ? 'OK' : 'Problem'}</Badge> {r.text}</p>)}
            {checks.results?.every((r) => r.ok) && (
              <p>If messages still do not arrive, the Meta app may be in Development mode: then only people with a role in the app are answered.</p>
            )}
          </div>
        </Card>
      )}
    </>
  );
}
