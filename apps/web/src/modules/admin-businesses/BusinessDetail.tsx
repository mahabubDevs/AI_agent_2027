import { useQuery } from '../../shared/api/useQuery';
import { Button, Card, Status } from '../../shared/ui';
import type { UsageReport } from '../analytics/types';
import { UsageReportView } from '../analytics/UsageReportView';

export function BusinessDetail({ id, name, onClose }: { id: string; name: string; onClose: () => void }) {
  const { data, error } = useQuery<UsageReport>(`/admin/analytics/businesses/${id}?days=30`);
  return (
    <Card title={`${name}: last 30 days`}>
      <Button onClick={onClose}>Close</Button>
      {data ? <UsageReportView report={data} /> : <Status error={error} />}
    </Card>
  );
}
