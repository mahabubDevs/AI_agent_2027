import type { ReactNode } from 'react';
import styles from './ui.module.css';

export type Column<T> = [title: string, cell: (row: T) => ReactNode];

export function DataTable<T>({ columns, rows, keyOf, empty = 'Nothing here yet.' }: {
  columns: Column<T>[];
  rows: T[];
  keyOf?: (row: T) => string;
  empty?: string;
}) {
  if (!rows.length) return <p className={styles.muted}>{empty}</p>;
  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <thead>
          <tr>{columns.map(([title]) => <th key={title}>{title}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={keyOf?.(row) ?? (row as { _id?: string })._id ?? i}>
              {columns.map(([title, cell]) => <td key={title}>{cell(row)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
