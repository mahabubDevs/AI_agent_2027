import { useState } from 'react';
import { useQuery } from '../../shared/api/useQuery';
import { Status } from '../../shared/ui';
import { ConversationList } from './ConversationList';
import styles from './inbox.module.css';
import { Thread } from './Thread';
import type { ConversationRow } from './types';

export function InboxPage() {
  const { data, error } = useQuery<ConversationRow[]>('/conversations', 5000);
  const [selected, setSelected] = useState('');
  if (!data) return <Status error={error} />;
  return (
    <div className={styles.split}>
      <ConversationList rows={data} selected={selected} onSelect={setSelected} />
      {selected && <Thread key={selected} id={selected} />}
    </div>
  );
}
