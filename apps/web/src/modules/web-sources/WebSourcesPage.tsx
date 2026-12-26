import { useQuery } from '../../shared/api/useQuery';
import { Card, Form, Muted } from '../../shared/ui';
import { webSourcesApi } from './api';
import { PageChoices } from './PageChoices';
import { SourceCard } from './SourceCard';
import type { WebSource } from './types';

export function WebSourcesPage() {
  const { data, error, reload } = useQuery<WebSource[]>('/web-sources', 5000);
  return (
    <>
      <Card title="Add your website">
        <Muted>
          The AI first uses your FAQs, products, documents, offers and updates. Only when they do not have the answer, it looks in the
          text of your website and Facebook Page. If the answer is not there either, a person is asked to reply.
        </Muted>
        <Form clearOnSave submit="Add website" fields={[{ name: 'address', label: 'Website address', placeholder: 'https://www.example.com', hint: 'Up to 30 public pages are read, again every day. Text inside pictures is not read.' }]}
          onSubmit={async (v) => { await webSourcesApi.addWebsite(v.address); reload(); }} />
      </Card>
      {data && <PageChoices sources={data} onAdded={reload} />}
      {error && <Card><Muted>{error}</Muted></Card>}
      {data?.map((source) => <SourceCard key={source._id} source={source} onChange={reload} />)}
    </>
  );
}
