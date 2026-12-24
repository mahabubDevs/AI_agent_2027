import { Bot, CircleAlert, CircleHelp, Database, MessageSquare, TriangleAlert, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { request } from '../../shared/api/client';
import { useQuery } from '../../shared/api/useQuery';
import { dateTime } from '../../shared/lib/format';
import { attempt, BarChart, Button, Card, lastDays, Status, Tiles } from '../../shared/ui';
import styles from './overview.module.css';
import { SetupChecklist } from './SetupChecklist';
import type { Alert, Today } from './types';

export function OverviewPage() {
  const today = useQuery<Today>('/analytics/today', 10_000);
  const alerts = useQuery<Alert[]>('/alerts', 10_000);
  const profile = useQuery<{ name: string }>('/business/profile');
  const usage = useQuery<{ days: { day: string }[] }>('/analytics?days=14', 60_000);
  if (!today.data) return <Status error={today.error} />;
  const t = today.data;
  return (
    <>
      <div className={styles.hero}>
        <div>
          <h2>{profile.data ? `Welcome, ${profile.data.name}` : 'Welcome'}</h2>
          <p>{t.waiting ? `${t.waiting} conversation(s) are waiting for a person.` : 'No conversation is waiting for you.'}</p>
        </div>
        <Link to="/inbox">Open inbox</Link>
      </div>
      {alerts.data?.map((alert) => (
        <div className={styles.alert} key={alert._id} role="alert">
          <TriangleAlert size={18} aria-hidden />
          <span>{alert.message}<small>{dateTime(alert.updatedAt)}</small></span>
          <Button onClick={() => attempt(request(`/alerts/${alert._id}/resolve`, 'POST'), alerts.reload)}>Dismiss</Button>
        </div>
      ))}
      <Tiles items={[
        ['Messages today', t.received, MessageSquare], ['AI replies', t.aiReplies, Bot, 'good'],
        ['Cached replies', t.cachedReplies, Database, 'good'], ['FAQ replies', t.faqReplies, CircleHelp, 'good'],
        ['Failed', t.failed, CircleAlert, t.failed ? 'bad' : undefined],
        ['Waiting for a person', t.waiting, UserRound, t.waiting ? 'warn' : undefined],
      ]} />
      <div className={styles.columns}>
        <Card title="Messages received, last 14 days">
          {usage.data
            ? <BarChart unit="messages" points={lastDays(usage.data.days, 14, (d) => d.received)} />
            : <Status error={usage.error} />}
        </Card>
        <SetupChecklist />
      </div>
    </>
  );
}
