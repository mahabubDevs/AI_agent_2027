import { request } from '../../shared/api/client';
import { useQuery } from '../../shared/api/useQuery';
import { Card, DataTable, Form, Muted, Status } from '../../shared/ui';
import type { ModelPrice } from './types';

export function PricingPage() {
  const { data, error, reload } = useQuery<ModelPrice[]>('/admin/model-prices');
  return (
    <>
      <Card title="Set a listed price">
        <Muted>US dollars per million tokens, copied from the provider's price page. Used for estimates of new requests.</Muted>
        <Form submit="Save price"
          fields={[
            { name: 'provider', label: 'Provider', type: 'select', options: ['openai', 'anthropic', 'gemini', 'openai_compatible'].map((v) => ({ value: v, label: v })) },
            { name: 'model', label: 'Model name' },
            { name: 'inputPerMillion', label: 'Input price', type: 'number' },
            { name: 'outputPerMillion', label: 'Output price', type: 'number' },
          ]}
          onSubmit={async (v) => {
            await request('/admin/model-prices', 'PUT', {
              provider: v.provider, model: v.model, inputPerMillion: Number(v.inputPerMillion), outputPerMillion: Number(v.outputPerMillion),
            });
            reload();
          }} />
      </Card>
      <Card>
        {!data ? <Status error={error} /> : (
          <DataTable rows={data} columns={[
            ['Provider', (p) => p.provider], ['Model', (p) => p.model], ['Input', (p) => `$${p.inputPerMillion}`], ['Output', (p) => `$${p.outputPerMillion}`],
          ]} />
        )}
      </Card>
    </>
  );
}
