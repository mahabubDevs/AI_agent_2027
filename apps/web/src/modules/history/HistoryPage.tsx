import { useQuery } from '../../shared/api/useQuery';
import { dateTime } from '../../shared/lib/format';
import { Card, DataTable, Status } from '../../shared/ui';
import type { Reply } from './types';

export function HistoryPage() {
  const { data, error } = useQuery<Reply[]>('/conversations/history');
  if (!data) return <Status error={error} />;
  return (
    <Card>
      <DataTable rows={data} columns={[
        ['Time', (r) => dateTime(r.createdAt)], ['Customer asked', (r) => r.question], ['Reply', (r) => r.answer],
        ['From', (r) => r.source], ['Status', (r) => (r.error ? `${r.status}: ${r.error}` : r.status)],
      ]} />
    </Card>
  );
}
