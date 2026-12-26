import { useQuery } from '../../shared/api/useQuery';
import { attempt, Card, Muted, Status, Switch } from '../../shared/ui';
import type { Channel } from '../channels/types';
import { autoReplyApi } from './api';
import styles from './auto-reply.module.css';
import { ChannelSwitches } from './ChannelSwitches';

export function AutoReplyPage() {
  const main = useQuery<{ on: boolean }>('/business/auto-reply');
  const channels = useQuery<Channel[]>('/channels');
  if (!main.data || !channels.data) return <Card><Status error={main.error || channels.error} /></Card>;
  const { on } = main.data;
  return (
    <>
      <Card>
        <div className={styles.row}>
          <div>
            <h2 className={styles.main}>Auto reply</h2>
            <Muted>
              {on ? 'The AI answers everywhere that is switched on below.' : 'Everything is off. New messages wait for you in the Inbox.'}
            </Muted>
          </div>
          <Switch label="Auto reply everywhere" on={on} onChange={(next) => attempt(autoReplyApi.setAll(next), main.reload)} />
        </div>
      </Card>
      {channels.data.map((c) => <ChannelSwitches key={c._id} channel={c} disabled={!on} onDone={channels.reload} />)}
      {!channels.data.some((c) => c.type === 'facebook') && (
        <Card title="Facebook"><Muted>No Page is connected yet. <a href="/channels">Connect a Facebook Page</a></Muted></Card>
      )}
      {!channels.data.some((c) => c.type === 'whatsapp') && (
        <Card title="WhatsApp"><Muted>No number is connected yet. <a href="/channels">Connect a WhatsApp number</a></Muted></Card>
      )}
      <Muted>While something is off, its messages still arrive in the Inbox. Messages received while it was off are not answered later.</Muted>
    </>
  );
}
