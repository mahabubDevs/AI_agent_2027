import styles from './inbox.module.css';
import type { ConversationRow } from './types';

export function ConversationList({ rows, selected, onSelect }: {
  rows: ConversationRow[]; selected: string; onSelect: (id: string) => void;
}) {
  return (
    <ul className={styles.list}>
      {rows.map((c) => (
        <li key={c._id}>
          <button type="button" onClick={() => onSelect(c._id)}
            className={[styles.row, c._id === selected && styles.selected, c.mode === 'human' && styles.waiting].filter(Boolean).join(' ')}>
            {c.contact}
            <small>{c.via} · {c.mode === 'human' ? 'needs a person' : 'automatic'}</small>
          </button>
        </li>
      ))}
      {rows.length === 0 && <li>No conversations yet.</li>}
    </ul>
  );
}
