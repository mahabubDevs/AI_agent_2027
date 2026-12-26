import styles from './ui.module.css';

/** An on/off switch that also says its state in words. */
export function Switch({ label, on, disabled, onChange }: { label: string; on: boolean; disabled?: boolean; onChange: (on: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} className={styles.switch} onClick={() => onChange(!on)}>
      <span aria-hidden>{on ? 'ON' : 'OFF'}</span><i aria-hidden />
    </button>
  );
}
