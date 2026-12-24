import type { LucideIcon } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import styles from './ui.module.css';

export function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className={styles.card}>
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}

export type TileItem = [label: string, value: ReactNode, icon?: LucideIcon, tone?: 'good' | 'warn' | 'bad'];

export function Tiles({ items }: { items: TileItem[] }) {
  return (
    <div className={styles.tiles} style={{ "--columns": items.length <= 5 ? items.length : Math.ceil(items.length / 2) } as CSSProperties}>
      {items.map(([label, value, Icon, tone]) => (
        <div className={styles.tile} key={label}>
          <div><span>{label}</span><b>{value}</b></div>
          {Icon && <i className={`${styles.icon} ${tone ? styles[tone] : ''}`}><Icon size={18} aria-hidden /></i>}
        </div>
      ))}
    </div>
  );
}

export function Badge({ tone, children }: { tone?: 'good' | 'bad'; children: ReactNode }) {
  return <span className={`${styles.badge} ${tone ? styles[tone] : ''}`}>{children}</span>;
}

export const Muted = ({ children }: { children: ReactNode }) => <p className={styles.muted}>{children}</p>;

/** Shown while loading, or when loading failed. */
export const Status = ({ error }: { error: string }) => (
  <p className={error ? styles.bad : styles.muted} role="status">{error || 'Loading…'}</p>
);
export const Actions = ({ children }: { children: ReactNode }) => <div className={styles.actions}>{children}</div>;
