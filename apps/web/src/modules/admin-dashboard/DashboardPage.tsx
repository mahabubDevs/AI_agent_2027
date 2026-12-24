import {
  Activity, Building2, CircleOff, Clock, CreditCard, FlaskConical, MessageCircle, MessageSquareReply,
  Pause, Phone, RefreshCw, TrendingDown, TrendingUp, Users,
} from 'lucide-react';
import { request } from '../../shared/api/client';
import { useQuery } from '../../shared/api/useQuery';
import { percent } from '../../shared/lib/format';
import { attempt, BarChart, Button, Card, DataTable, lastDays, Status, Tiles } from '../../shared/ui';
import styles from './dashboard.module.css';
import type { PlatformDashboard } from './types';

function Breakdown({ title, label, data }: { title: string; label: string; data: Record<string, number> }) {
  return (
    <Card title={title}>
      <DataTable rows={Object.entries(data).sort(([a], [b]) => b.localeCompare(a)).slice(0, 8)} keyOf={([k]) => k}
        columns={[[label, ([k]) => k], ['Count', ([, v]) => v]]} />
    </Card>
  );
}

export function DashboardPage() {
  const { data, error, reload } = useQuery<PlatformDashboard>('/admin/analytics', 60_000);
  if (!data) return <Status error={error} />;
  const { today, businesses, growth } = data;
  const registrations = Object.entries(data.registrations.byDay).map(([day, count]) => ({ day, count }));
  return (
    <>
      <div className={styles.toolbar}>
        <Button onClick={() => attempt(request('/admin/analytics/refresh', 'POST'), reload)}>
          <RefreshCw size={15} aria-hidden />Refresh now
        </Button>
      </div>
      <Tiles items={[
        ['Businesses', today.totalBusinesses, Building2], ['Active today', today.activeToday, Activity, 'good'],
        ['Replies today', today.replies, MessageSquareReply, 'good'], ['Unique customers today', today.uniqueCustomers, Users],
        ['Facebook Pages', today.facebookPages, MessageCircle], ['WhatsApp numbers', today.whatsappNumbers, Phone],
      ]} />
      <div className={styles.charts}>
        <Card title="Automatic replies, last 30 days">
          <BarChart unit="replies" points={lastDays(data.days, 30, (d) => d.aiReplies + d.cachedReplies + d.faqReplies)} />
        </Card>
        <Card title="New businesses, last 30 days">
          <BarChart unit="businesses" points={lastDays(registrations, 30, (d) => d.count)} />
        </Card>
      </div>
      <p className={styles.heading}>Growth, last 30 days</p>
      <Tiles items={[
        ['Trial', businesses.trial ?? 0, FlaskConical], ['Paid', businesses.paid ?? 0, CreditCard, 'good'],
        ['Inactive subscription', businesses.inactive ?? 0, CircleOff, 'warn'],
        ['No reply for 30 days', businesses.inactive30Days ?? 0, Clock, 'warn'], ['Suspended', businesses.suspended ?? 0, Pause, 'bad'],
        ['Conversion rate', percent(growth.conversionRate), TrendingUp, 'good'], ['Churn rate', percent(growth.churnRate), TrendingDown, 'bad'],
      ]} />
      <div className={styles.grid}>
        <Breakdown title="Registrations by week" label="Week of" data={data.registrations.byWeek} />
        <Breakdown title="Registrations by month" label="Month" data={data.registrations.byMonth} />
        <Breakdown title="By industry" label="Industry" data={data.byIndustry} />
        <Breakdown title="By connected channel" label="Channel" data={data.byChannel} />
      </div>
    </>
  );
}
