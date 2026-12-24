import { useState } from 'react';
import { useQuery } from '../../shared/api/useQuery';
import { optionalNumber } from '../../shared/lib/format';
import { Actions, attempt, Button, Card, Form, Muted, Status } from '../../shared/ui';
import { aiApi } from './api';
import type { AiSettingsView } from './types';

export function AiSettingsPage() {
  const { data, error, reload } = useQuery<AiSettingsView>('/ai-settings');
  const [provider, setProvider] = useState('');
  const [result, setResult] = useState('');
  if (!data) return <Status error={error} />;
  const chosen = data.providers.find((p) => p.id === (provider || data.settings?.provider)) ?? data.providers[0];
  return (
    <Card title="AI provider">
      <Muted>{data.maskedKey ? `Saved key: ${data.maskedKey}` : 'No key saved.'} Your provider bills you directly.</Muted>
      <Form submit="Save"
        initial={{ maxTokens: 1000, timeoutMs: 15000, dailyLimit: 500, ...data.settings, provider: chosen.id }}
        onChange={(v) => setProvider(v.provider)}
        fields={[
          { name: 'provider', label: 'Provider', type: 'select', options: data.providers.map((p) => ({ value: p.id, label: p.label })) },
          { name: 'model', label: 'Model name' },
          { name: 'apiKey', label: data.maskedKey ? 'New API key (leave empty to keep)' : 'API key', type: 'password', optional: !!data.maskedKey },
          ...(chosen.customBaseUrl ? [{ name: 'baseUrl', label: 'Base URL (https)' }] : []),
          { name: 'temperature', label: 'Temperature (empty uses the model default)', type: 'number' as const, optional: true },
          { name: 'maxTokens', label: 'Maximum tokens per reply', type: 'number' },
          { name: 'timeoutMs', label: 'Timeout in milliseconds', type: 'number' },
          { name: 'dailyLimit', label: 'Daily AI request limit', type: 'number' },
        ]}
        onSubmit={async (v) => {
          await aiApi.save({
            provider: v.provider, model: v.model, apiKey: v.apiKey || undefined,
            baseUrl: chosen.customBaseUrl ? v.baseUrl : null, temperature: optionalNumber(v.temperature),
            maxTokens: Number(v.maxTokens), timeoutMs: Number(v.timeoutMs), dailyLimit: Number(v.dailyLimit),
          });
          reload();
        }} />
      <Actions>
        <Button onClick={() => { setResult('Testing…'); aiApi.test().then((r) => setResult(r.message), (e: Error) => setResult(e.message)); }}>
          Test connection
        </Button>
        {data.maskedKey && <Button variant="danger" onClick={() => confirm('Delete the API key?') && attempt(aiApi.deleteKey(), reload)}>Delete key</Button>}
      </Actions>
      <p role="status">{result}</p>
    </Card>
  );
}
