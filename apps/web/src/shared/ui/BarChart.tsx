import styles from './chart.module.css';

export interface Point { day: string; value: number }

const short = (day: string) => new Date(`${day}T00:00:00`).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

/** One series over days. A day with no record counts as zero. */
export function lastDays(rows: { day: string }[], length: number, value: (row: any) => number): Point[] {
  const byDay = new Map(rows.map((r) => [r.day, value(r)]));
  return Array.from({ length }, (_, i) => {
    const day = new Intl.DateTimeFormat('en-CA').format(Date.now() - (length - 1 - i) * 86_400_000);
    return { day, value: byDay.get(day) ?? 0 };
  });
}

export function BarChart({ points, unit }: { points: Point[]; unit: string }) {
  // An even top keeps the middle gridline on a whole number.
  const peak = Math.max(...points.map((p) => p.value), 1);
  const step = 10 ** Math.floor(Math.log10(peak));
  const max = [2, 4, 6, 10, 20].map((n) => n * step).find((n) => n >= peak)!;
  return (
    <div className={styles.chart} role="group" aria-label={`${unit} per day`}>
      <div className={styles.axis} aria-hidden><span>{max}</span><span>{max / 2}</span><span>0</span></div>
      <div className={styles.plot}>
        {points.map((p) => (
          <div key={p.day} className={styles.column} tabIndex={0} aria-label={`${short(p.day)}: ${p.value} ${unit}`}>
            <div className={styles.bar} style={{ height: `${(p.value / max) * 100}%` }} />
            <span className={styles.tip}><b>{p.value.toLocaleString()}</b>{short(p.day)}</span>
          </div>
        ))}
      </div>
      <div className={styles.labels} aria-hidden>
        <span>{short(points[0].day)}</span><span>{short(points[Math.floor(points.length / 2)].day)}</span><span>Today</span>
      </div>
    </div>
  );
}
