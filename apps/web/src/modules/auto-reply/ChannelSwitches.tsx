import { attempt, Card, Switch } from '../../shared/ui';
import type { Channel } from '../channels/types';
import { autoReplyApi } from './api';
import styles from './auto-reply.module.css';

interface Props { channel: Channel; disabled: boolean; onDone: () => void }

export function ChannelSwitches({ channel: c, disabled, onDone }: Props) {
  const save = (body: Parameters<typeof autoReplyApi.update>[1]) => attempt(autoReplyApi.update(c._id, body), onDone);
  const facebook = c.type === 'facebook';
  const comments = c.commentMode !== 'off';
  return (
    <Card title={`${c.name} (${facebook ? 'Facebook' : 'WhatsApp'})`}>
      <div className={styles.row}>
        <div><b>{facebook ? 'Messenger inbox' : 'WhatsApp messages'}</b><small>Customers see “typing…” while the AI writes</small></div>
        <Switch label={`${facebook ? 'Messenger' : 'WhatsApp'} replies for ${c.name}`} on={c.automation} disabled={disabled}
          onChange={(automation) => save({ automation })} />
      </div>
      {facebook && (
        <div className={styles.row}>
          <div>
            <b>Comments</b>
            {comments ? (
              <select aria-label={`How to reply to comments on ${c.name}`} value={c.commentMode} disabled={disabled}
                onChange={(e) => save({ commentMode: e.target.value as Channel['commentMode'] })}>
                <option value="public">Reply publicly under the comment</option>
                <option value="private">Reply privately by message</option>
              </select>
            ) : <small>Comments are not answered automatically</small>}
          </div>
          <Switch label={`Comment replies for ${c.name}`} on={comments} disabled={disabled}
            onChange={(next) => save({ commentMode: next ? (c.lastCommentMode ?? 'public') : 'off' })} />
        </div>
      )}
    </Card>
  );
}
