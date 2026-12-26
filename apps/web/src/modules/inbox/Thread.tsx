import { useState } from 'react';
import { useQuery } from '../../shared/api/useQuery';
import { attempt, Button, Card, Muted, Status } from '../../shared/ui';
import { inboxApi } from './api';
import styles from './inbox.module.css';
import { MessageList } from './MessageList';
import type { Conversation } from './types';

export function Thread({ id }: { id: string }) {
  const { data, error, reload } = useQuery<Conversation>(`/conversations/${id}`, 4000);
  const [draft, setDraft] = useState('');
  const [teach, setTeach] = useState(false);
  if (!data) return <Status error={error} />;
  const human = data.mode === 'human';
  return (
    <Card title={data.contact}>
      <Muted>{human ? (data.handoverReason ?? 'A person is replying') : 'Replies are automatic'}</Muted>
      <Button onClick={() => attempt(inboxApi.setMode(id, human ? 'handback' : 'takeover'), reload)}>
        {human ? 'Hand back to automation' : 'Take over'}
      </Button>
      <MessageList messages={data.messages} />
      {data.canReply ? (
        <form className={styles.composer} onSubmit={(e) => {
          e.preventDefault();
          attempt(inboxApi.reply(id, draft, teach), () => { setDraft(''); setTeach(false); reload(); });
        }}>
          <textarea required rows={2} value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Reply" />
          <Button type="submit" variant="primary">Send</Button>
          <label className={styles.teach}>
            <input type="checkbox" checked={teach} onChange={(e) => setTeach(e.target.checked)} />
            Teach the AI: give everyone this answer to the customer's last question
          </label>
        </form>
      ) : <Muted>This conversation can no longer be replied to (reply window or channel).</Muted>}
    </Card>
  );
}
