import { dateTime } from '../../shared/lib/format';
import styles from './inbox.module.css';
import type { Message } from './types';

export function MessageList({ messages }: { messages: Message[] }) {
  return (
    <div className={styles.thread}>
      {messages.map((m) => (
        <div key={m._id} className={`${styles.bubble} ${m.direction === 'out' ? styles.mine : ''}`}>
          {m.body}
          <small>{m.source} · {dateTime(m.createdAt)}{m.status === 'failed' && ` · not sent: ${m.error}`}</small>
        </div>
      ))}
    </div>
  );
}
