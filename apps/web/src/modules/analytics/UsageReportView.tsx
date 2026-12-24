import { number, usd } from '../../shared/lib/format';
import { Card, DataTable, Muted, Tiles } from '../../shared/ui';
import type { UsageReport } from './types';

export function UsageReportView({ report }: { report: UsageReport }) {
  const t = report.totals;
  return (
    <>
      <Tiles items={[
        ['Messages received', number(t.received)], ['AI replies', number(t.aiReplies)], ['Cached replies', number(t.cachedReplies)],
        ['FAQ replies', number(t.faqReplies)], ['Failed', number(t.failed)], ['Handed to a person', number(t.handovers)],
      ]} />
      <Card title="AI usage and cost">
        <Tiles items={[
          ['API requests', number(t.apiRequests)], ['Input tokens', number(t.inputTokens)], ['Output tokens', number(t.outputTokens)],
          ['Estimated cost', usd(t.estimatedCost)], ['Average AI reply time', `${(t.averageAiMs / 1000).toFixed(1)} s`],
        ]} />
        <Muted>Estimated from listed prices; your provider's bill is final. Models with no listed price count as zero.</Muted>
      </Card>
      <Card title="Customers">
        <Tiles items={[
          ['New (sum of daily)', number(t.newContacts)], ['Returning (sum of daily)', number(t.returningContacts)],
          ['Product inquiries', number(t.productInquiries)], ['Price inquiries', number(t.priceInquiries)],
          ['Order intent (estimate)', number(t.orderIntents)], ['Interested (estimate)', number(t.interested)],
          ['Abandoned inquiries', number(t.abandonedInquiries)],
        ]} />
      </Card>
      <Card title="Replies by channel">
        <DataTable rows={Object.entries(report.byChannel)} keyOf={([k]) => k}
          columns={[['Channel', ([k]) => k], ['Replies', ([, v]) => number(v)]]} />
      </Card>
      <Card title="Day by day">
        <DataTable rows={report.days} keyOf={(d) => d.day} columns={[
          ['Day', (d) => d.day], ['Received', (d) => d.received], ['AI', (d) => d.aiReplies], ['Cached', (d) => d.cachedReplies],
          ['FAQ', (d) => d.faqReplies], ['Failed', (d) => d.failed], ['Unique customers', (d) => d.uniqueContacts], ['Cost', (d) => usd(d.estimatedCost)],
        ]} />
      </Card>
    </>
  );
}
