import { useQuery } from '../../shared/api/useQuery';
import { Muted, Status } from '../../shared/ui';
import type { UsageReport } from './types';
import { UsageReportView } from './UsageReportView';

export function AnalyticsPage() {
  const { data, error } = useQuery<UsageReport>('/analytics?days=30', 60_000);
  if (!data) return <Status error={error} />;
  return (
    <>
      <Muted>Last 30 days, refreshed every few minutes.</Muted>
      <UsageReportView report={data} />
    </>
  );
}
