import { useState } from 'react';
import { Button } from './Button';
import styles from './ui.module.css';

export function CopyValue({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <>
      <span className={styles.copyLabel}>{label}</span>
      <div className={styles.copyValue}>
        <code>{value}</code>
        <Button onClick={() => navigator.clipboard.writeText(value).then(() => setCopied(true))}>{copied ? 'Copied' : 'Copy'}</Button>
      </div>
    </>
  );
}
